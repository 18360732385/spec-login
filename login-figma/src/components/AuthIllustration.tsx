/**
 * 右侧插画面板
 * 还原 Figma Login1 右栏：#E2F0FF 底 + SVG grid 网格 + 渐变装饰圆 + 中心 UI 卡片示意
 */
export function AuthIllustration() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-panel">
      {/* 网格底纹 */}
      <svg
        className="absolute inset-0 h-full w-full opacity-60"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <defs>
          <pattern
            id="grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="#B3D2FF"
              strokeWidth="0.6"
            />
          </pattern>
          <radialGradient id="fade" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#E2F0FF" stopOpacity="0" />
            <stop offset="100%" stopColor="#E2F0FF" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        <rect width="100%" height="100%" fill="url(#fade)" />
      </svg>

      {/* 上沿渐变 */}
      <div className="absolute inset-x-0 top-0 h-40 bg-panel-fade" />

      {/* 装饰圆 */}
      <div className="pointer-events-none absolute left-[-80px] top-28 h-[280px] w-[280px] rounded-full bg-brand-deep opacity-80 blur-2xl" />
      <div className="pointer-events-none absolute right-[-60px] bottom-24 h-[260px] w-[260px] rounded-full bg-brand-soft opacity-70 blur-2xl" />

      {/* 中心卡片示意（代表登录业务） */}
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5">
        <div className="h-40 w-56 rounded-[20px] border border-white/70 bg-white/80 p-4 shadow-[0_20px_60px_rgba(22,93,255,0.18)] backdrop-blur">
          <div className="mb-3 h-2 w-16 rounded-full bg-brand-200" />
          <div className="mb-2 h-2 w-24 rounded-full bg-brand-100" />
          <div className="mb-4 h-2 w-20 rounded-full bg-brand-100" />
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-brand-600" />
            <div className="flex-1">
              <div className="mb-1 h-2 w-full rounded-full bg-brand-100" />
              <div className="h-2 w-16 rounded-full bg-brand-100" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand-600" />
          <span className="h-2 w-2 rounded-full bg-brand-200" />
          <span className="h-2 w-2 rounded-full bg-brand-200" />
        </div>
      </div>

      {/* 右上角装饰方块 */}
      <div className="absolute right-12 top-12 h-5 w-5 rounded-md bg-brand-soft" />
      <div className="absolute right-10 top-20 h-3 w-3 rounded bg-brand-deep" />
    </div>
  );
}
