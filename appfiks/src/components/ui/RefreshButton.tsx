import { useState, useEffect, useRef } from "react";
import { RefreshCw } from "lucide-react";

export interface RefreshButtonProps {
  onRefresh: () => void | Promise<void>;
  loading?: boolean;
  cooldownSeconds?: number;
  label?: string;
  size?: "sm" | "md";
  variant?: "default" | "outline" | "ghost";
  className?: string;
  showCountdown?: boolean;
}

export function RefreshButton({
  onRefresh,
  loading = false,
  cooldownSeconds = 3,
  label = "Segarkan",
  size = "sm",
  variant = "outline",
  className = "",
  showCountdown = true,
}: RefreshButtonProps) {
  const [cooldown, setCooldown] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const handleClick = async () => {
    if (cooldown > 0 || isRefreshing || loading) return;

    setIsRefreshing(true);
    setCooldown(cooldownSeconds);

    try {
      await Promise.resolve(onRefresh());
    } catch (err) {
      console.error("Gagal menyegarkan data:", err);
    } finally {
      setIsRefreshing(false);
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    timerRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const isSpinning = isRefreshing || loading;
  const isDisabled = cooldown > 0 || isSpinning;

  const sizeClasses =
    size === "sm"
      ? "px-2.5 py-1.5 text-xs gap-1.5 rounded-xl"
      : "px-3.5 py-2 text-sm gap-2 rounded-xl";

  const variantClasses =
    variant === "outline"
      ? "border border-[#DCE3DE] bg-white text-[#526158] hover:bg-[#F8FAF7] hover:text-[#17211C] shadow-2xs"
      : variant === "default"
      ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
      : "bg-transparent text-[#526158] hover:bg-stone-100 hover:text-[#17211C]";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isDisabled}
      title={
        cooldown > 0
          ? `Mohon tunggu ${cooldown} detik sebelum menyegarkan kembali.`
          : "Segarkan data tabel (jeda 3 detik untuk mencegah spam)"
      }
      className={`inline-flex items-center justify-center font-medium transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 select-none ${sizeClasses} ${variantClasses} ${className}`}
    >
      <RefreshCw
        size={size === "sm" ? 13 : 15}
        className={`transition-transform duration-500 ${
          isSpinning ? "animate-spin text-emerald-600" : ""
        }`}
      />
      {label && (
        <span>
          {isSpinning
            ? "Memuat..."
            : cooldown > 0 && showCountdown
            ? `${label} (${cooldown}s)`
            : label}
        </span>
      )}
      {!label && cooldown > 0 && showCountdown && (
        <span className="text-[10px] font-mono font-semibold ml-0.5">
          {cooldown}s
        </span>
      )}
    </button>
  );
}

export default RefreshButton;
