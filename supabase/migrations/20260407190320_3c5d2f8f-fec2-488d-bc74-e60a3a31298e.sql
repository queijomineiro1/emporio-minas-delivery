
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _config record;
  _rules jsonb;
  _signup_coins int;
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );

  -- Credit signup Uai Coins if enabled
  SELECT is_active, earn_rules INTO _config FROM public.uai_coin_config LIMIT 1;
  IF _config IS NOT NULL AND _config.is_active THEN
    _rules := _config.earn_rules;
    IF (_rules->'signup'->>'enabled')::boolean THEN
      _signup_coins := COALESCE((_rules->'signup'->>'coins')::int, 0);
      IF _signup_coins > 0 THEN
        INSERT INTO public.uai_coin_transactions (user_id, amount, type, description)
        VALUES (NEW.id, _signup_coins, 'earn', 'Bônus de cadastro');
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;
