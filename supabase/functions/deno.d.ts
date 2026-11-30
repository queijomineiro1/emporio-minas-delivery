// Ambient declarations for Supabase Edge Functions (Deno runtime)
declare const Deno: {
  env: {
    get(key: string): string | undefined;
    set(key: string, value: string): void;
    delete(key: string): void;
    has(key: string): boolean;
    toObject(): Record<string, string>;
    [key: string]: any;
  };
  serve(
    handler: (req: Request, info?: any) => Response | Promise<Response> | any
  ): void;
  serve(
    options: any,
    handler?: (req: Request, info?: any) => Response | Promise<Response> | any
  ): void;
  [key: string]: any;
};

declare module "https://*" {
  export const createClient: any;
  const anyContent: any;
  export default anyContent;
}
