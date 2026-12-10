import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AccordionItemData {
  question: string;
  answer: string;
}

export function Accordion({
  items,
  className,
  defaultOpen,
}: {
  items: AccordionItemData[];
  className?: string;
  defaultOpen?: string;
}) {
  return (
    <BaseAccordion.Root
      className={cn("w-full", className)}
      defaultValue={defaultOpen ? [defaultOpen] : []}
      data-slot="accordion"
    >
      {items.map((item, index) => (
        <BaseAccordion.Item
          key={item.question}
          value={item.question}
          className="group/item border-b border-line"
        >
          <BaseAccordion.Header>
            <BaseAccordion.Trigger className="group flex w-full items-center justify-between gap-5 py-5 text-left">
              <span className="font-display text-[15px] font-semibold tracking-tight text-ink transition group-hover/item:text-brand-700 group-data-[panel-open]:text-brand-700 sm:text-base">
                {item.question}
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white transition duration-300 group-hover/item:border-sun-500/60 group-data-[panel-open]:rotate-45 group-data-[panel-open]:border-sun-500 group-data-[panel-open]:bg-sun-rise group-data-[panel-open]:text-brand-950">
                <Plus className="h-4 w-4" />
              </span>
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel
            keepMounted
            className="accordion-panel"
          >
            <div className="pb-6 pr-12 text-sm leading-7 text-muted">{item.answer}</div>
          </BaseAccordion.Panel>
          <span className="sr-only">Item {index + 1}</span>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
