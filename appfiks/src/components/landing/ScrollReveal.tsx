import React, {
  useEffect,
  useRef,
  useState,
} from "react";

// Animation types
export type RevealAnimation =
  | "fade-up"
  | "fade-in"
  | "fade-left"
  | "fade-right"
  | "scale";

interface ScrollRevealProps {
  children: React.ReactNode;
  animation?: RevealAnimation;
  delay?: number;
  duration?: number;
  threshold?: number;
  className?: string;
  once?: boolean;
  as?: string;
}

const animationStyles: Record<
  RevealAnimation,
  {
    from: React.CSSProperties;
    to: React.CSSProperties;
  }
> = {
  "fade-up": {
    from: {
      opacity: 0,
      transform: "translateY(24px)",
    },
    to: {
      opacity: 1,
      transform: "translateY(0)",
    },
  },

  "fade-in": {
    from: {
      opacity: 0,
    },
    to: {
      opacity: 1,
    },
  },

  "fade-left": {
    from: {
      opacity: 0,
      transform: "translateX(-24px)",
    },
    to: {
      opacity: 1,
      transform: "translateX(0)",
    },
  },

  "fade-right": {
    from: {
      opacity: 0,
      transform: "translateX(24px)",
    },
    to: {
      opacity: 1,
      transform: "translateX(0)",
    },
  },

  scale: {
    from: {
      opacity: 0,
      transform: "scale(0.96)",
    },
    to: {
      opacity: 1,
      transform: "scale(1)",
    },
  },
};

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  animation = "fade-up",
  delay = 0,
  duration = 600,
  threshold = 0.05,
  className = "",
  once = true,
  as: _Tag = "div",
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const [isVisible, setIsVisible] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] =
    useState(false);

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", handler);

    return () => {
      mediaQuery.removeEventListener("change", handler);
    };
  }, []);

  // Intersection Observer
  useEffect(() => {
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    const element = ref.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);

          if (once) {
            observer.unobserve(element);
          }
        } else if (!once) {
          setIsVisible(false);
        }
      },
      {
        threshold,
        rootMargin: "0px 0px -40px 0px",
      },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, once, prefersReducedMotion]);

  const animationConfig = animationStyles[animation];

  const style: React.CSSProperties = prefersReducedMotion
    ? {}
    : {
        ...animationConfig.from,
        ...(isVisible ? animationConfig.to : {}),
        transition: `
          opacity ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms,
          transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms
        `,
        willChange: "opacity, transform",
      };

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
};

// Convenience wrapper for staggered children
export const ScrollRevealGroup: React.FC<{
  children: React.ReactNode;
  animation?: RevealAnimation;
  stagger?: number;
  className?: string;
}> = ({
  children,
  animation = "fade-up",
  stagger = 80,
  className = "",
}) => {
  return (
    <div className={className}>
      {React.Children.map(children, (child, index) => (
        <ScrollReveal
          animation={animation}
          delay={index * stagger}
        >
          {child}
        </ScrollReveal>
      ))}
    </div>
  );
};