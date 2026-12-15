export default function Footer() {
  return (
    <footer className="w-full bg-brand-navy text-white">
      <div className="mx-auto flex max-w-280 flex-col gap-8 px-4 pt-10 pb-6 md:gap-12 md:px-6 md:pt-16 md:pb-8">
        <div className="grid w-full grid-cols-[max-content_1fr] gap-x-12 gap-y-8 md:flex md:justify-between md:gap-x-8">
          {/* Brand */}
          <div className="col-span-2 flex w-full flex-col gap-4 md:w-[400px]">
            <div className="flex h-10 w-fit items-center gap-2.25 py-2">
              <span className="text-[10px] font-extrabold leading-none tracking-normal text-white">
                Logo
              </span>
              <span className="text-[19px] font-bold leading-none tracking-normal text-white">
                Brand name
              </span>
            </div>

            <p className="text-base font-normal leading-[19px] tracking-normal text-white/70">
              Find repair shops and Repair Cafés across Munich, and keep good
              things in use.
            </p>
          </div>

          {/* Navigation */}
          <div className="flex w-fit flex-col gap-3.5">
            <h3 className="text-sm font-medium leading-[17px] tracking-widest uppercase text-white/60">
              Navigate
            </h3>
            <a
              href="#search"
              className="text-base font-normal leading-[19px] tracking-normal text-white/90 hover:underline"
            >
              Find a repair
            </a>
            <a
              href="#how-it-works"
              className="text-base font-normal leading-[19px] tracking-normal text-white/90 hover:underline"
            >
              How it works
            </a>
          </div>

          {/* Legal */}
          <div className="flex w-fit flex-col gap-3.5">
            <h3 className="text-sm font-medium leading-[17px] tracking-widest uppercase text-white/60">
              Legal
            </h3>
            <span className="text-base font-normal leading-[19px] tracking-normal text-white/90">
              Imprint
            </span>
            <span className="text-base font-normal leading-[19px] tracking-normal text-white/90">
              Privacy policy
            </span>
            <span className="text-base font-normal leading-[19px] tracking-normal text-white/90">
              Contact
            </span>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px w-full bg-white/15" />

        {/* Bottom footer */}
        <div className="flex w-full flex-col justify-between gap-2 text-sm font-normal leading-[17px] tracking-normal text-white/60 md:flex-row">
          <p>© 2026 Brand name</p>
          <p>A repair-finding platform for Munich</p>
        </div>
      </div>
    </footer>
  );
}
