import { useEffect, useState } from "react";
import { BellRing, BellOff, Send, ShieldAlert, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/page-header";
import { apiErrorMessage, apiPost } from "@/lib/api";
import { disablePush, enablePush, getPushState, pushSupported, type PushState } from "@/lib/push";

export function PushToggle() {
  const [state, setState] = useState<PushState>("off");
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (!pushSupported()) {
      setState("unsupported");
      return;
    }
    let cancelled = false;
    getPushState()
      .then((next) => {
        if (!cancelled) setState(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-check after the user changes browser permission from settings.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible" || !pushSupported()) return;
      getPushState()
        .then(setState)
        .catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const turnOn = async () => {
    setBusy(true);
    try {
      const next = await enablePush();
      setState(next);
      if (next === "subscribed") toast.success("Notifications are on for this device.");
      else if (next === "denied") toast.error("Your browser blocked notifications. Allow them in site settings.");
      else toast.error("Permission was not granted.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      setState(await disablePush());
      toast.success("Notifications are off for this device.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    try {
      await apiPost("/notifications/push/test");
      toast.success("Test sent. Check your phone or computer notification area.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setTesting(false);
    }
  };

  const on = state === "subscribed";

  return (
    <SectionCard
      title="Push notifications"
      action={
        <span className="flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-brand-700">
          <Smartphone className="h-3 w-3" /> Any device
        </span>
      }
    >
      <div className="flex items-start gap-3">
        <span
          className={
            on
              ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"
              : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sun-500/15 text-sun-700"
          }
        >
          {on ? <BellRing className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold">
            {on ? "On for this device" : state === "denied" ? "Blocked by your browser" : "Off for this device"}
          </p>
          <p className="mt-1 text-[10px] leading-5 text-muted">
            Get alerts for new quotation, payment, project and support messages even when this website is closed.
            <br />
            On iPhone, first add the site to your Home Screen, then open it from there to turn this on.
          </p>
          {state === "denied" ? (
            <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-5 text-amber-700">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Open your browser site settings and allow notifications for this site, then come back.
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {state === "subscribed" ? (
              <>
                <Button size="sm" variant="secondary" loading={testing} onClick={() => void sendTest()}>
                  <Send className="h-3.5 w-3.5" /> Send test
                </Button>
                <Button size="sm" variant="ghost" loading={busy} onClick={() => void turnOff()}>
                  Turn off this device
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="primary"
                loading={busy}
                disabled={state === "unsupported"}
                onClick={() => void turnOn()}
              >
                <BellRing className="h-3.5 w-3.5" />
                {state === "unsupported" ? "Not supported here" : "Turn on notifications"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
