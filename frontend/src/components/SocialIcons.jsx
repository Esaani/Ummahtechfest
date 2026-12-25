/* Shared social links (header + footer). Only networks the project actually has URLs for. */
export default function SocialIcons({ linkClassName = '' }) {
  return (
    <>
      <a className={linkClassName} href="https://www.facebook.com/share/1Axmq4Sbh1/?mibextid=wwXIfr" target="_blank" rel="noreferrer" aria-label="Facebook">
        <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
      </a>
      <a className={linkClassName} href="https://www.instagram.com/ummahtechfest?igsh=bDNjc3E5cXE3MXZi&utm_source=qr" target="_blank" rel="noreferrer" aria-label="Instagram">
        <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
      </a>
      <a className={linkClassName} href="https://www.tiktok.com/@ummahtechfest?_r=1&_t=ZS-96nlsy1Of6j" target="_blank" rel="noreferrer" aria-label="TikTok">
        <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
      </a>
      <a className={linkClassName} href="https://chat.whatsapp.com/J9Sb6IZinng9whYsboVIqd" target="_blank" rel="noreferrer" aria-label="WhatsApp group">
        <svg className="w-[18px] h-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor">
                <path d="M19.11 17.47c-.27-.14-1.58-.78-1.82-.87-.24-.09-.42-.14-.6.14-.18.27-.69.87-.85 1.05-.16.18-.31.2-.58.07-.27-.14-1.13-.42-2.15-1.33-.79-.7-1.33-1.57-1.49-1.84-.16-.27-.02-.41.12-.55.12-.12.27-.31.4-.47.13-.16.18-.27.27-.45.09-.18.04-.34-.02-.47-.07-.14-.6-1.45-.82-1.98-.22-.53-.44-.46-.6-.47h-.51c-.18 0-.47.07-.71.34-.24.27-.93.91-.93 2.22 0 1.31.95 2.58 1.09 2.76.14.18 1.87 2.86 4.53 4.01.63.27 1.12.43 1.5.55.63.2 1.2.17 1.65.1.5-.07 1.58-.65 1.8-1.27.22-.62.22-1.15.15-1.27-.07-.12-.24-.2-.51-.34z"/>
                <path d="M26.67 5.33A14.66 14.66 0 0 0 16.02 1C8.01 1 1.5 7.5 1.5 15.5c0 2.56.67 5.05 1.95 7.25L1 31l8.49-2.41A14.46 14.46 0 0 0 16.02 30c8.01 0 14.52-6.5 14.52-14.5 0-3.87-1.51-7.52-3.87-10.17zM16.02 27.6c-2.18 0-4.31-.59-6.17-1.7l-.44-.26-5.04 1.43 1.41-4.91-.29-.5a12.05 12.05 0 0 1-1.86-6.16C3.63 9 9.13 3.5 16.02 3.5c3.23 0 6.26 1.26 8.54 3.54a12.01 12.01 0 0 1 3.54 8.46c0 6.89-5.5 12.1-12.08 12.1z"/>
              </svg>
      </a>
    </>
  )
}
