export default function TabCoreLogo({ subtitle = 'CUSTOM POS & BILLING SOFTWARE', size = 'md' }) {
  const iconSize = size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textSize = size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/tabcore-icon.svg"
        alt="tabCore.tech"
        className={`${iconSize} shrink-0 rounded-xl shadow-xs`}
      />
      <div>
        <div className={`${textSize} font-extrabold tracking-tight leading-none text-[#133C42] dark:text-white`}>
          tabCore<span className="text-[#E55B34]">.tech</span>
        </div>
        {subtitle && (
          <p className="mt-0.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
