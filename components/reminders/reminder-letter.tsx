import { Button } from "@/components/ui/button";

/** The reminder guests read: a short letter with one button to their RSVP. */
export function ReminderLetter({
  dear,
  title,
  message,
  replyBy,
  button,
  href,
  closing,
  couple,
}: {
  dear?: string;
  title: string;
  message: string;
  replyBy?: string | null;
  button: string;
  href: string;
  closing: string;
  couple: string;
}) {
  return (
    <div className="bg-card space-y-6 rounded-2xl border p-6 text-center shadow-sm sm:p-10">
      <h2 className="text-3xl leading-tight break-words sm:text-4xl">{title}</h2>
      <div className="space-y-4">
        {dear && <p className="font-serif text-xl">{dear}</p>}
        <p className="mx-auto max-w-prose break-words whitespace-pre-line">{message}</p>
        {replyBy && <p className="text-muted-foreground">{replyBy}</p>}
      </div>
      <Button asChild size="lg" className="w-full sm:w-auto">
        {/* a normal link: the website part of the address (#rsvp) needs a full page load */}
        <a href={href}>{button}</a>
      </Button>
      <p className="whitespace-pre-line">
        {closing}
        <br />
        <span className="font-serif text-xl">{couple}</span>
      </p>
    </div>
  );
}
