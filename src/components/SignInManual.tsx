import type { ReactNode } from "react";
import { ManualDialog, type ManualItem, type ManualSection } from "./ManualDialog";

const list = "flex list-disc flex-col gap-1 pl-5";
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-fg">{children}</strong>;

/** Screenshots come from `scripts/capture-manuals.mjs`; the red numbers in them match the items below. */
const shot = (name: string, height: number, phoneHeight: number) => ({
  image: { src: `/images/manuals/sign-in-${name}.webp`, width: 1400, height },
  phoneImage: { src: `/images/manuals/sign-in-${name}-phone.webp`, width: 780, height: phoneHeight },
});

const sections: ManualSection[] = [
  {
    ...shot("form", 1350, 1382),
    alt: "Shop sign in page, numbered 1 to 4: email address, password, Remember me for 30 days and the Sign in to workspace button.",
    items: [
      { heading: "Email address", body: "Type the email your account was registered with. Each shop has its own sign in page, so check that the name at the top is yours." },
      { heading: "Password", body: "Capital and small letters matter. Select the eye to see what you typed." },
      { heading: "Remember me for 30 days", body: "Tick this only on your own phone or computer. Without it, you are signed out when you close the browser, or after 12 hours." },
      { heading: "Sign in to workspace", body: "Opens your shop dashboard." },
    ],
  },
  {
    ...shot("error", 682, 768),
    alt: "Sign in page with the message Invalid email, password or business, numbered 5.",
    items: [
      {
        heading: "If you see this message",
        body: (
          <>
            Check your email, your password and the shop name at the top, then try again. After 5 wrong passwords, your account locks for 15 minutes and shows this same message, even with the right password.
          </>
        ),
      },
    ],
  },
  {
    ...shot("menu", 822, 822),
    alt: "Profile menu open on the dashboard, numbered 6 to 8: the profile button, Switch to dark theme and Sign out.",
    items: [
      { heading: "Open your profile menu", body: "Once you are signed in, select your initials at the top right of any page." },
      {
        heading: "Change the theme",
        body: (
          <>
            Select <B>Switch to dark theme</B>, or <B>Switch to light theme</B> to go back. Your choice is saved in this browser only. On the sign in page, use the moon or sun icon at the top right.
          </>
        ),
      },
      { heading: "Sign out", body: "Takes you back to the sign in page. It signs out this browser only, so sign out on each phone or computer you use." },
    ],
  },
];

const notes: ManualItem[] = [
  {
    heading: "If you cannot sign in",
    body: (
      <ul className={list}>
        <li>
          <B>Locked out:</B> wait 15 minutes, then type carefully. One more wrong password locks it again.
        </li>
        <li>
          <B>Forgot your password:</B> there is no reset yet. Contact ATech.
        </li>
        <li>
          <B>Too many requests:</B> wait 15 minutes, then try again.
        </li>
      </ul>
    ),
  },
  {
    heading: "On a shared computer",
    body: (
      <ul className={list}>
        <li>Leave Remember me unticked.</li>
        <li>Do not let the browser save your password.</li>
        <li>Sign out when you finish.</li>
      </ul>
    ),
  },
];

/** One page manual for signing in, signing out and the theme, opened from the shop sign in page. */
export function SignInManual() {
  return <ManualDialog trigger="Sign in guide" title="How to sign in, sign out and change the theme" intro="Match the red numbers in each picture to the steps below it." sections={sections} notes={notes} />;
}
