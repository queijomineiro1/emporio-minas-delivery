import { motion } from "framer-motion";

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  highlight?: string;
  className?: string;
  action?: React.ReactNode;
}

const SectionTitle = ({ title, subtitle, highlight, className = "", action }: SectionTitleProps) => {
  const renderTitle = () => {
    if (!highlight) return title;
    const parts = title.split(highlight);
    if (parts.length < 2) return title;
    return (
      <>
        {parts[0]}
        <span className="text-[hsl(40,50%,42%)]">{highlight}</span>
        {parts[1]}
      </>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className={`flex items-start justify-between mb-4 ${className}`}
    >
      <div
        className="inline-block px-5 py-3 rounded-xl"
        style={{
          background: "rgba(255, 248, 235, 0.65)",
          backdropFilter: "blur(3px)",
          WebkitBackdropFilter: "blur(3px)",
        }}
      >
        <h2 className="text-2xl md:text-3xl font-bold font-serif-display text-[hsl(20,30%,18%)]">
          {renderTitle()}
        </h2>
        <div className="w-10 h-[2px] bg-[hsl(40,50%,42%)] mt-1.5 rounded-full" />
        {subtitle && (
          <p className="text-sm md:text-base text-muted-foreground mt-1.5 font-sans-body">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex-shrink-0 mt-2">{action}</div>}
    </motion.div>
  );
};

export default SectionTitle;
