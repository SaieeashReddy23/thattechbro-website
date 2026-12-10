// One place for site-wide facts.
export const SITE = {
  name: 'ThatTechBro',
  url: 'https://thattechbro.com',
  email: 'hello@thattechbro.com',
  founder: 'Venkata Saieeash',
  whatsapp: '+91 96296 24617',
  whatsappLink: 'https://wa.me/919629624617',
  description: 'ThatTechBro builds websites with an AI enquiry helper for local shops, clinics and coaching centres in India.',
  formEndpoint: 'https://api.web3forms.com/submit',
  formKey: 'c6076591-0f2f-4e8e-9a85-9f2e69af22be',
  // The enquiry helper's address, once it is deployed (for example https://ttb-helper.<name>.workers.dev).
  // Empty means the chat box is left off the site. PUBLIC_HELPER_URL overrides it for local testing.
  helperUrl: (import.meta.env.PUBLIC_HELPER_URL as string | undefined) ?? '',
};

export const CATEGORY_LABEL = { tech: 'Tech', personal: 'Personal' } as const;

export function formatDate(d: Date) {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}
