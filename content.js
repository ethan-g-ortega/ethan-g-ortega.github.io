window.SITE_CONTENT = {
  email: "ethanortega316@gmail.com",
  // Add full profile URLs here when ready.
  linkedin: "",
  books: [
    { title: "Life 3.0", author: "Max Tegmark", cover: "media/life-3-0.png", note: "This book was genuinely life-changing. It’s what pushed me to major in Computer Science. I read it in 2019 when I was 15, and when the pandemic hit in 2020, I tested out of high school to pursue Computer Science at RCC. I loved the opening tale of the Omega Team and the explorations of hypothetical futures that followed." },
    { title: "The Obstacle Is the Way", author: "Ryan Holiday", cover: "media/the-obstacle-is-the-way.png", note: "This book still rings through my head today. Anytime I face a hardship, I repeat to myself, “The obstacle is the way.” I’ve kept up with Ryan Holiday’s work ever since and find inspiration in every new release. In summary, Marcus Aurelius was that guy." }
  ],
  places: [
    { name: "Chiang Mai, Thailand — Sticky Falls", image: "media/travel-forest-original.jpeg", caption: "", orientation: "portrait" },
    { name: "Krabi, Thailand", image: "media/travel-boat-original.jpeg", caption: "", orientation: "sideways" },
    { name: "New York City", image: "media/newyork.JPG", caption: "", orientation: "portrait" },
    { name: "The Strokes in Philadelphia", image: "media/the-strokes-philly.jpg", caption: "", orientation: "portrait" }
    // Replace with { name: "Place name", image: "media/trip.jpg", caption: "Your memory" }
  ],
  // A local MP4/WebM path or direct HTTPS video URL. Leave blank for the placeholder.
  drummingVideo: "media/drums-please-ethan.mp4",
  videoCaption: "My first recital, three months into learning drums.",
  career: [
  {
    "company": "PAM",
    "role": "Software Engineer, Integrations",
    "dates": "Mar 2026 – Sep 2026",
    "summary": "I built and maintained the integrations behind PAM’s voice agent, from customer lookup to booking and rescheduling. I worked directly with dealerships and vendors, led production incident response and managed the operations team supporting those integrations.",
    "metrics": [
      [
        "500+",
        "dealerships served by PAM"
      ],
      [
        "11",
        "integrations across the platform"
      ],
      [
        "~74%",
        "lower service-matching inference cost"
      ]
    ],
    "highlights": [
      [
        "Architecture",
        "I helped consolidate 11 integration repos into PAM Service Engine. I built a shared TypeScript interface so the agent could request a service in plain language while the backend handled each provider’s API."
      ],
      [
        "Customer features",
        "I turned dealership requirements into configurable rules for lead times, loaners and advisor routing. I shipped 30+ live configurations and built booking features for recalls and covered maintenance."
      ],
      [
        "Reliability",
        "I traced failed bookings across CloudWatch and DynamoDB, worked with vendors on API issues and introduced configurable timeouts and feature flags for staged rollouts."
      ],
      [
        "Model evaluation",
        "I hand-labeled 500 examples and built a model evaluation workbench. We rolled out a lower-cost model after production shadow tests showed comparable quality and latency."
      ],
      [
        "Leadership",
        "I built a call investigation dashboard and a custom agent environment that surfaced relevant runbooks. I coached my direct reports in weekly office hours so they could resolve routine issues and advise dealers directly."
      ]
    ],
    "stack": "TypeScript · REST APIs / webhooks · AWS Lambda · DynamoDB · CloudWatch · Vitest · Feature flags · LLM evaluations"
  },
  {
    "company": "STELLA Automotive AI",
    "role": "Business Development Representative → Software Engineer",
    "dates": "Sep 2024 – Mar 2026 · Moved into engineering in 2025",
    "summary": "I started out talking with dealerships about how they handled calls. When I moved into engineering, I worked on the other side of those conversations, tracing reported issues and giving the operations team tools to investigate them.",
    "metrics": [],
    "highlights": [
      [
        "Support",
        "When a dealership reported a problem, I found the call in Datadog and replayed requests in Postman to isolate the cause."
      ],
      [
        "Configuration",
        "I replaced direct production database edits with an editor that validated changes, saved backups and recorded who changed what."
      ],
      [
        "Delivery",
        "I shipped four React and TypeScript workflows covering CSV imports, bulk record creation, phone directories and notifications. I also built reporting tools with FastAPI and PostgreSQL."
      ]
    ],
    "stack": "React · TypeScript · Python · FastAPI · SQLAlchemy · PostgreSQL · Datadog · Postman"
  }
]
};
