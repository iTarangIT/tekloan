export const siteConfig = {
  name: "iTarang Technologies",
  // CHANGE: the new domain, without a trailing slash.
  url: "https://www.NEW-DOMAIN.com",
  // Saved in connect_leads.source: the table is shared with itarang.com, whose
  // own entries leave it empty. Changing this splits the history in two.
  leadSource: "tekloan",
  // Where people go after their details are saved. While this is empty they see
  // a thank-you message instead.
  connectRedirectUrl:
    "https://consumer-credit.bharatpe.in/creditHome.html?utm_campaign=BPCreditLine&utm_partner=itarang_CL&utm_content=B0-1234&utm_medium=WA_Notification&journey_type=2" as string,
};
