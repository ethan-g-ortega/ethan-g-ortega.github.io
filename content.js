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
    "summary": "On dealership calls, I worked with service teams to answer a practical question. When a caller asks for an appointment, which times can the agent actually offer? I turned those answers into rules for service eligibility, lead times, transportation and advisor routing.",
    "metrics": [
      [
        "6",
        "dealership systems integrated"
      ],
      [
        "30+",
        "live scheduling configurations"
      ],
      [
        "~114",
        "locations in a booking investigation"
      ]
    ],
    "highlights": [
      [
        "Provider integrations",
        "I mapped six providers to one TypeScript interface for customer lookup and booking. I worked directly with vendors to resolve access limits and clarify webhook behavior."
      ],
      [
        "Troubleshooting",
        "I managed an operations team and held weekly office hours to coach my direct reports on troubleshooting and dealer communication. I built a dashboard with simplified call logs and a custom agent environment that linked issues to runbooks."
      ],
      [
        "Model evaluation",
        "I built a service-matching evaluation workbench and ran production shadow tests. We rolled out a model that cut inference cost by about 74% with comparable quality and latency."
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
