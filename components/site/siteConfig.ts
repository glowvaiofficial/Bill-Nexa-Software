export const SITE = {
  name: 'Vyapar Deepam',
  company: 'Vyapar Deepam Consultancy Services',
  tagline: 'Your Growth, Our Responsibility',
  budgetLine: 'All Within Your Budget.',
  phoneDisplay: '+91 99127 99855',
  phoneTel: 'tel:+919912799855',
  whatsapp: 'https://wa.me/919912799855?text=Hi%20Vyapar%20Deepam%2C%20I%20want%20to%20know%20more%20about%20Vyapar%20Deepam',
  fssai: '',
  appUrl: '/login',
  registerUrl: '/register',
};

export const siteStyles = `
/* The app's global stylesheet greys every paragraph; on the public site paragraphs take their colour from their section. */
p { color: inherit; }
@keyframes hfc-rise { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
@keyframes hfc-tear { from { clip-path: inset(0 0 100% 0) } to { clip-path: inset(0 0 0 0) } }
.hfc-rise { animation: hfc-rise 1s cubic-bezier(.2,.7,.2,1) both; }
.hfc-tear { animation: hfc-tear 1.3s cubic-bezier(.6,.1,.2,1) both; }
.hfc-paper { background-color: #FBF8F2; background-image: radial-gradient(rgba(23,19,15,.035) 1px, transparent 1px); background-size: 4px 4px; }
.hfc-jag { -webkit-mask: linear-gradient(-45deg, transparent 8px, #000 0) 0 100%/16px 100% repeat-x, linear-gradient(45deg, transparent 8px, #000 0) 0 100%/16px 100% repeat-x; mask: linear-gradient(-45deg, transparent 8px, #000 0) 0 100%/16px 100% repeat-x, linear-gradient(45deg, transparent 8px, #000 0) 0 100%/16px 100% repeat-x; }
@media (prefers-reduced-motion: reduce) { .hfc-rise,.hfc-tear { animation: none } }
`;
