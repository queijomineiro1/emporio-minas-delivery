import coffeeImg from "@/assets/coffee-decoration.png";

const CoffeeDecoration = () => {
  return (
    <div
      className="absolute right-[-60px] top-0 pointer-events-none select-none hidden md:block"
      aria-hidden="true"
      style={{ zIndex: 1 }}
    >
      <img
        src={coffeeImg}
        alt=""
        loading="lazy"
        width={768}
        height={1024}
        className="w-[220px] lg:w-[280px]"
        style={{
          opacity: 0.12,
          filter: "blur(0.5px) saturate(0.85)",
        }}
      />
    </div>
  );
};

export default CoffeeDecoration;
