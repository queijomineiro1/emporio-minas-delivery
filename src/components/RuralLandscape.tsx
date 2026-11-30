import ruralLandscape from "@/assets/rural-landscape.jpg";

const RuralLandscape = () => {
  return (
    <section
      className="relative w-full overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
      style={{ height: "clamp(200px, 28vw, 420px)" }}
    >
      {/* Landscape image with mask fade into wood background */}
      <img
        src={ruralLandscape}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-bottom"
        loading="lazy"
        style={{
          objectPosition: "center 70%",
          maskImage: "linear-gradient(to bottom, transparent 0%, black 30%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 30%)",
        }}
      />

      {/* Bottom warm tint to blend with footer */}
      <div
        className="absolute bottom-0 left-0 right-0 z-10"
        style={{
          height: "25%",
          background:
            "linear-gradient(to top, hsl(18 47% 20% / 0.6) 0%, transparent 100%)",
        }}
      />
    </section>
  );
};

export default RuralLandscape;
