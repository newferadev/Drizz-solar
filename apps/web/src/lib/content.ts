export const BUSINESS = {
  name: import.meta.env.VITE_BUSINESS_NAME || "Drizz Solar",
  phone: import.meta.env.VITE_BUSINESS_PHONE || "+2348000000000",
  whatsapp: import.meta.env.VITE_BUSINESS_WHATSAPP || "2348000000000",
  email: import.meta.env.VITE_BUSINESS_EMAIL || "hello@example.com",
  location: "Lagos, Nigeria",
  hours: "Monday–Saturday, 8:00–18:00",
};

export const whatsappLink = (message = "Hello Drizz Solar, I would like to speak about a solar installation.") =>
  `https://wa.me/${BUSINESS.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

export interface Solution {
  slug: string;
  title: string;
  short: string;
  kicker: string;
  description: string;
  image?: string;
  benefits: string[];
  useCases: string[];
  considerations: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const SOLUTIONS: Solution[] = [
  {
    slug: "residential-solar",
    title: "Residential solar",
    short: "Quiet, dependable power for your home — sized around the way your family actually uses energy.",
    kicker: "For house",
    description:
      "A home solar system should cover the appliances you depend on without forcing you to rebuild your daily routine. We begin with your load profile, backup hours and roof or mounting conditions, then design an inverter, battery and panel package around it.",
    image: "/images/hero-solar-home.jpg",
    benefits: [
      "Power for lights, fans, refrigeration, internet and selected air conditioners",
      "Lower generator runtime and fuel spend",
      "Battery backup that can grow with your needs",
      "One system for solar, grid and generator charging",
    ],
    useCases: [
      "Family homes with frequent grid interruptions",
      "New builds planning inverter and solar from the start",
      "Homes replacing a noisy generator with a cleaner backup system",
    ],
    considerations: [
      "Roof type, shade and the space you have for panels",
      "Start-up power for pumps, air conditioners and refrigerators",
      "Battery type and how much power it can safely give",
      "Future expansion and a safe location for equipment",
    ],
    faqs: [
      { question: "Can I start small and add more later?", answer: "Yes, if the inverter and battery architecture are chosen for expansion. We plan the initial system with future load in mind." },
      { question: "Will solar run my air conditioner?", answer: "Often, yes. It depends on the unit, how many run at once, backup hours and the battery and panel capacity." },
      { question: "How long does a home installation take?", answer: "Most standard installations take one to three working days after equipment is on site. Complex roofs or electrical work can add time." },
    ],
  },
  {
    slug: "commercial-solar",
    title: "Commercial solar",
    short: "Cut operating cost and keep your business open when the grid is not available.",
    kicker: "For shop & office",
    description:
      "Commercial energy needs are less forgiving. A clinic, office, school or retail space cannot pause when the grid drops. We assess your operating schedule, critical circuits and load pattern, then propose a system that protects uptime without oversizing the spend.",
    benefits: [
      "Continuity for critical work areas and equipment",
      "Reduced diesel and grid spend during working hours",
      "Load prioritisation instead of powering everything at once",
      "Clear equipment records and maintenance planning",
    ],
    useCases: [
      "Offices with computers, cooling and workstations",
      "Clinics and diagnostic centres",
      "Retail spaces, salons and restaurants",
      "Schools, training centres and small production sites",
    ],
    considerations: [
      "Three-phase power and how loads are shared",
      "Start-up current from motors and compressors",
      "Operating hours and weekend load profile",
      "Metering, safety isolation and staff training",
    ],
    faqs: [
      { question: "Can you work with our electrician?", answer: "Yes. We can coordinate with your facility team and require safe isolation and access during the installation." },
      { question: "Do you support three-phase systems?", answer: "Yes, subject to a site assessment and suitable equipment selection." },
      { question: "Can the system prioritise critical loads?", answer: "Yes. A distribution plan can keep selected circuits backed up while high-load equipment stays on grid or generator." },
    ],
  },
  {
    slug: "hybrid-inverters",
    title: "Hybrid inverter systems",
    short: "One intelligent hub for solar, battery, grid and generator charging.",
    kicker: "The engine",
    description:
      "A hybrid inverter manages several energy sources without manual switching. It decides when to charge from solar, when to use the battery and when to pass grid or generator power through. The result is a simpler system with fewer moving parts.",
    image: "/images/solar-inverter-renewables.jpg",
    benefits: [
      "Solar, battery, grid and generator inputs in one system",
      "Automatic source switching",
      "Monitoring and fault visibility, depending on the model",
      "A foundation for later battery or panel expansion",
    ],
    useCases: [
      "Homes and businesses with an existing generator",
      "Sites adding solar in phases",
      "Installations where a single clean equipment location matters",
    ],
    considerations: [
      "Batteries that work with the inverter and how they connect to it",
      "Normal and start-up output limits",
      "Generator power quality and size",
      "Airflow, earthing and protection from power spikes",
    ],
    faqs: [
      { question: "What is the difference between hybrid and off-grid?", answer: "A hybrid system can use grid or generator input as well as solar and battery. An off-grid system is designed to operate without a utility supply." },
      { question: "Can a hybrid inverter work without solar panels?", answer: "Yes. It can charge from grid or generator and use the battery for backup. Panels can be added later if the model supports it." },
      { question: "Do all batteries work with all hybrid inverters?", answer: "No. Battery communication and voltage must match the inverter. We select tested combinations rather than guessing." },
    ],
  },
  {
    slug: "off-grid-solar",
    title: "Off-grid solar",
    short: "Independent power for sites where the grid is unreliable or not present.",
    kicker: "Standalone",
    description:
      "Off-grid systems need a more careful energy budget because there is no utility supply to fall back on. We design around daily consumption, seasonal solar yield and a realistic reserve so the system can carry the site through low-sun days.",
    benefits: [
      "Operation without a grid connection",
      "Solar charging with battery reserve",
      "Suitable for remote or new sites",
      "Generator support can be included where needed",
    ],
    useCases: [
      "Rural homes and farm buildings",
      "Remote offices, security posts and stores",
      "New sites awaiting a utility connection",
    ],
    considerations: [
      "Daily and seasonal energy budget",
      "How many days the battery must last without sun",
      "Panel mounting and theft protection",
      "Backup generator integration and maintenance access",
    ],
    faqs: [
      { question: "How many days of backup should I plan for?", answer: "It depends on the site and season. Many off-grid designs use one to two days of usable battery reserve, with a generator or load management plan for longer low-sun periods." },
      { question: "Can an off-grid system be connected to the grid later?", answer: "Often, but the inverter and wiring must be selected for that path. Tell us if a future grid connection is possible." },
      { question: "Is off-grid more expensive?", answer: "Usually, because it needs more battery and panel capacity for the same load. A site assessment gives a realistic comparison." },
    ],
  },
  {
    slug: "inverter-installation",
    title: "Inverter installation",
    short: "Safe, neat installation with the protection and documentation your system deserves.",
    kicker: "Install",
    description:
      "An inverter is only as good as its installation. We plan cable routes, isolation, earthing, surge protection and ventilation before mounting equipment. The system is tested under load and handed over with clear operating guidance.",
    benefits: [
      "Correct cable sizing and protective devices",
      "Neat equipment layout and labelled circuits",
      "Load testing before handover",
      "Clear documentation and operator guidance",
    ],
    useCases: [
      "New inverter installations",
      "Replacing an undersized or failed inverter",
      "Relocating equipment during a renovation",
    ],
    considerations: [
      "Existing wiring condition and earthing",
      "Dedicated circuits and load separation",
      "Battery compatibility",
      "Clearance and cooling around equipment",
    ],
    faqs: [
      { question: "Can you install equipment I already bought?", answer: "We can assess it first. Compatibility, condition, serial numbers and warranty terms must be checked before we accept the installation." },
      { question: "Will you change my building wiring?", answer: "Only what the design requires. We explain the circuit changes before work starts and keep the installation tidy." },
      { question: "Do you provide a handover?", answer: "Yes. We test the system, explain normal operation and provide the equipment and warranty records we can verify." },
    ],
  },
  {
    slug: "battery-upgrades",
    title: "Battery upgrades",
    short: "More backup time, safer storage and a battery bank that matches your inverter.",
    kicker: "Battery",
    description:
      "Battery capacity is often the first limit customers hit. We check the inverter's supported battery list, the existing bank's age and chemistry, and your real backup load before recommending an upgrade. Mixing incompatible batteries is never a shortcut we take.",
    benefits: [
      "Longer runtime for the appliances you need",
      "Correct voltage and communication with the inverter",
      "Safer fusing, isolation and ventilation",
      "A planned path for future capacity",
    ],
    useCases: [
      "Systems that run out of power too early",
      "Replacing lead-acid banks with lithium",
      "Adding capacity after a load increase",
    ],
    considerations: [
      "Inverter battery compatibility",
      "Age and condition of the existing bank",
      "How fast the battery can charge and give power",
      "Location, fire safety and ventilation",
    ],
    faqs: [
      { question: "Can I add one battery to an existing bank?", answer: "Only when the model, age and condition are compatible and the inverter supports the new total. Otherwise a separate compatible bank is safer." },
      { question: "Why does usable capacity differ from label capacity?", answer: "Batteries cannot give out all the power written on the label. Some power is lost in use, and makers keep a reserve to protect the battery. A 5 kWh battery does not give your appliances a full 5 kWh." },
      { question: "Is lithium always better?", answer: "Lithium usually offers more usable capacity and life for the cost, but the right choice depends on budget, inverter compatibility and site conditions." },
    ],
  },
  {
    slug: "solar-panel-installation",
    title: "Solar panel installation",
    short: "Panel arrays planned for yield, safety and the realities of your roof.",
    kicker: "Panels",
    description:
      "Panel count is not the whole design. Orientation, tilt, shading, mounting structure, cable runs and roof condition all affect output. We plan the array for the space you have and the energy you need.",
    benefits: [
      "Array sizing based on daily energy use",
      "Mounting and cable routes planned for the site",
      "Shading and orientation considered",
      "Safe DC isolation and surge protection",
    ],
    useCases: [
      "New solar arrays",
      "Expanding an existing array",
      "Roof or ground-mounted installations",
    ],
    considerations: [
      "Roof structure and waterproofing",
      "Shading from trees and nearby buildings",
      "Panel specification and warranty",
      "Cable protection and easy access for maintenance",
    ],
    faqs: [
      { question: "Do panels need direct sunlight all day?", answer: "They need good light, not constant direct sun. Shading on part of an array can affect output, so we assess it during the site visit." },
      { question: "Can panels be mounted on a flat roof?", answer: "Yes, with a tilted frame that is weighted or fixed down safely." },
      { question: "How much roof space do I need?", answer: "A typical 550W panel is roughly 2.3 m². Spacing, access and mounting type increase the real area required." },
    ],
  },
  {
    slug: "repairs-maintenance",
    title: "Repairs & maintenance",
    short: "Diagnose the real fault, restore safe operation and protect the life of your system.",
    kicker: "Aftercare",
    description:
      "When a system underperforms, the cause may be a battery, a connection, a setting or a failing appliance. We inspect the installation, review fault codes and test under load before recommending parts. Maintenance is planned around the equipment you actually have.",
    benefits: [
      "Fault diagnosis before parts replacement",
      "Safety checks on connections and protection",
      "Check how it performs against the original plan",
      "Maintenance records in your customer portal",
    ],
    useCases: [
      "Inverter alarms or repeated shutdowns",
      "Reduced battery runtime",
      "Low solar production",
      "Routine inspection after a season of use",
    ],
    considerations: [
      "Original installation details and equipment access",
      "Warranty terms and serial numbers",
      "Battery age and how often it has been used",
      "Safe isolation before any repair",
    ],
    faqs: [
      { question: "Do you repair systems you did not install?", answer: "We can inspect first. Acceptance depends on the equipment, documentation and safety condition of the existing installation." },
      { question: "How often should a system be serviced?", answer: "Follow the manufacturer's schedule. Many residential systems benefit from an annual inspection and a performance check." },
      { question: "Will maintenance be covered by warranty?", answer: "Only if the issue is covered by the actual manufacturer or installation warranty terms. We check the documents before promising cover." },
    ],
  },
];

export const FAQS = [
  { category: "Sizing", question: "How do I know what inverter capacity I need?", answer: "Start with the appliances you must run at the same time, then account for start-up surge from motors and compressors. Our calculator gives a preliminary size; a site assessment confirms the final design." },
  { category: "Sizing", question: "Why is daily energy different from connected load?", answer: "Connected load is the total power if every appliance runs at once. Daily energy adds time. A 100W television used for 5 hours takes 0.5 kWh. A 150W refrigerator switches on and off through the day." },
  { category: "Batteries", question: "How long will a battery run my appliances?", answer: "Divide the usable battery power by the load to get a rough run time. Example: a 5 kWh lithium battery with 90% usable capacity and 92% inverter efficiency gives about 4.1 kWh of output, before other losses and ageing." },
  { category: "Batteries", question: "Can I mix old and new batteries?", answer: "Mixing different ages, models or chemistries in one bank often causes imbalance and early failure. We check compatibility before recommending an addition." },
  { category: "Costs", question: "Why do solar quotes vary so much?", answer: "Equipment brand and model, battery chemistry, panel count, mounting, cable runs, protection, labour and warranty support all change the price. Compare what is included, not only the headline figure." },
  { category: "Costs", question: "Do you offer payment stages?", answer: "You can pay for accepted projects in stages in your customer account. The quotation shows the deposit and payment stages before you accept." },
  { category: "Installation", question: "How long does installation take?", answer: "A straightforward residential installation often takes one to three working days after equipment is on site. Commercial sites, roof work and electrical upgrades can take longer." },
  { category: "Installation", question: "Do I need a site inspection?", answer: "Yes, for a final design. We check the roof or mounting space, cable routes, earthing, how power is shared and where the equipment will sit before we commit to the work." },
  { category: "Maintenance", question: "What maintenance does a solar system need?", answer: "Check for dust, shade growth, loose connections, alarms and reduced output. Follow the manufacturer's service schedule and keep the equipment area ventilated and dry." },
  { category: "Warranty", question: "What does warranty cover?", answer: "Cover depends on the manufacturer and the actual product. We record the model, serial number and manufacturer terms for the equipment you receive. Wear, physical damage and installation issues are assessed separately." },
  { category: "Payments", question: "How are online payments verified?", answer: "Paystack tells us about every payment. We also check the payment with Paystack ourselves before we update your invoice. Returning to our website alone never marks a payment as paid." },
  { category: "Service area", question: "Do you install outside Lagos?", answer: "We assess projects outside Lagos case by case. Travel, logistics and support arrangements are confirmed before a quotation is accepted." },
];

export const PROCESS = [
  {
    number: "01",
    title: "Tell us what must stay on",
    text: "Lights, fridge, TV, AC, computer — tell us what you want to power and for how long.",
  },
  {
    number: "02",
    title: "We check your place",
    text: "We look at your wiring, your roof or space, and where the inverter and battery will stay.",
  },
  {
    number: "03",
    title: "You get a clear quote",
    text: "You see the equipment, the work and the payment stages before you pay anything.",
  },
  {
    number: "04",
    title: "We install and test",
    text: "We install neat, test everything, and show you how to use it. We stay reachable after.",
  },
];

export const HOME_FAQS = [
  {
    question: "How much does a solar system cost?",
    answer:
      "It depends on what you want to power and for how long. Use the free estimate to see a price range, then we confirm after checking your place.",
  },
  {
    question: "Will it run my AC and fridge?",
    answer:
      "Yes, if we size it for them. Tell us the appliances you want to run at the same time, and we will check the start-up load.",
  },
  {
    question: "How long does installation take?",
    answer:
      "Most homes take one to three working days after the equipment arrives. Shops, offices and bigger jobs can take longer.",
  },
  {
    question: "Can I pay small small?",
    answer:
      "Yes. Accepted jobs can be paid in stages. Your quote will show the deposit and the next payment.",
  },
  {
    question: "Do you work outside Lagos?",
    answer:
      "Lagos is our home. We handle other states case by case after we confirm travel and support.",
  },
];

export const COVERAGE = [
  "Lagos Island",
  "Lekki & Ajah",
  "Ikoyi & Victoria Island",
  "Ikeja & Maryland",
  "Yaba & Surulere",
  "Magodo & Ogudu",
  "Ogun & South-West by assessment",
  "Nationwide projects by arrangement",
];
