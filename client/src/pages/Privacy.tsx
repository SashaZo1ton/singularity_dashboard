import { LegalPage, Section, SupportEmail } from "@/components/LegalPage";
import { SELLER } from "@/lib/legal";
import { ASSISTANT_NAME } from "@shared/assistant";

/**
 * DRAFT. It describes what the code does. Text in [square brackets] depends on
 * answers from the owner or the hosting platform, and the whole page needs a
 * lawyer's review before real payments are switched on.
 */
export default function Privacy() {
  return (
    <LegalPage
      title="Privacy"
      draftNotice="Draft. Text in square brackets is still being confirmed."
    >
      <Section title="Who is responsible">
        {SELLER.name}, {SELLER.country}, runs this site and decides how your
        data is used. Contact: <SupportEmail />.
      </Section>
      <Section title="If you only read the index">
        You do not need an account. The server uses your IP address to limit how
        many requests one visitor can make. That count is held in memory and is
        not written to our database. Your display settings stay in your browser.
      </Section>
      <Section title="If you sign in">
        You sign in through Manus. We store the name, email, account identifier
        and sign-in method it gives us, when you first and last signed in, and
        the news articles you bookmark. A cookie keeps you signed in for up to a
        year, or until you sign out.
      </Section>
      <Section title="If you ask the assistant by voice">
        Your recording is sent to Manus, which turns it into text. We do not
        store it. [Whether Manus keeps a copy.] The text is sent to the AI model
        you select, from Google, OpenAI or Anthropic, through Manus. We do not
        save the text or the answer in our database. Please do not say anything
        private to {ASSISTANT_NAME}.
      </Section>
      <Section title="If you turn on the wake word">
        Your browser listens for the assistant’s name until you turn it off.
        Some browsers send that sound to their maker for recognition; Chrome
        sends it to Google. We do not receive it.
      </Section>
      <Section title="If you subscribe">
        Polar sells the subscription and handles your card, billing details and
        receipts. We never see your card number. We send Polar your account
        number and email, and store your subscription’s status, period and
        payment event numbers.
      </Section>
      <Section title="Visit statistics">
        Manus counts visits with Umami. It receives the address and title of the
        pages you open, the page that led you here, your browser language and
        screen size. It sets no cookies. It also receives your IP address;
        [whether that is stored, and for how long the statistics are kept].
      </Section>
      <Section title="Other services">
        The site is hosted by Manus. Our database is in the United States; the
        site itself runs in [hosting region]. Your browser loads fonts from
        Google and media from Manus, so both receive your IP address.
      </Section>
      <Section title="How long we keep it">
        Account data and bookmarks are kept until you ask us to delete your
        account. Payment records are kept for [period required by law].
      </Section>
      <Section title="Your choices">
        Write to <SupportEmail /> to get a copy of your data, correct it or have
        it deleted. We answer within [30] days. The law where you live may give
        you more rights, including a complaint to your data protection
        authority. We do not sell your data.
      </Section>
    </LegalPage>
  );
}
