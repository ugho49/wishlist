type NotificationPreviewProps = {
  title: string;
  body: string;
};

/** A phone lock screen showing a Wishlist notification: what the user is about to turn on. */
export const NotificationPreview = ({ title, body }: NotificationPreviewProps) => (
  <div
    aria-hidden
    className="relative flex flex-col items-center overflow-hidden rounded-2xl bg-[radial-gradient(120%_90%_at_85%_0%,rgb(191_212_215/0.55)_0%,transparent_55%),linear-gradient(160deg,#2f6a93_0%,#255376_55%,#173a55_100%)] px-4 pt-3.5 pb-5 text-white"
  >
    <p className="font-heading font-medium text-4xl leading-none tracking-wide">09:41</p>
    <p className="mt-0.5 mb-3 font-medium text-xs opacity-85">jeudi 24 décembre</p>
    <div className="relative w-full max-w-90">
      <div className="fade-in-0 slide-in-from-top-3 zoom-in-95 fill-mode-both relative z-1 flex animate-in gap-2.5 rounded-2xl bg-white/92 px-3 py-2.5 text-[#14293a] shadow-lifted backdrop-blur-md delay-200 duration-500">
        <img src="/icon_192x192.png" alt="" className="size-8.5 shrink-0 rounded-lg bg-white p-1 shadow-soft" />
        <div className="min-w-0 flex-1">
          <p className="flex justify-between font-semibold text-[#566b7a] text-[0.7rem] uppercase tracking-wide">
            <span>Wishlist</span>
            <span>maintenant</span>
          </p>
          <p className="font-semibold text-sm leading-snug">{title}</p>
          <p className="text-[#566b7a] text-[0.8rem] leading-snug">{body}</p>
        </div>
      </div>
      <div className="absolute inset-x-[6%] -bottom-2 h-6 rounded-xl bg-white/45" />
    </div>
  </div>
);
