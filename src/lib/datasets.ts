// Sample dataset gallery. All people, companies and domains are fictional (.example). Analysis uses the keyword heuristic in Demo mode (labelled in the UI).
import type { Lead, StageDef } from "./flow";
import type { Rule } from "./pipeline";

export type Dataset = { id: string; name: string; blurb: string; leads: Lead[]; stages?: StageDef[]; rules?: Rule[] };
const L = (id: string, source: Lead["source"], text: string): Lead => ({ id, source, text });
const rule = (id: string, name: string, field: Rule["field"], op: Rule["op"], value: string, action: Rule["action"], target: string): Rule => ({ id, name, enabled: true, field, op, value, action, target });

export const DATASETS: Dataset[] = [
  {
    id: "support", name: "Support tickets", blurb: "8 customer emails: outages, billing, how-to questions.",
    stages: [{ id: "open", label: "Open" }, { id: "investigating", label: "Investigating" }, { id: "waiting", label: "Waiting on customer" }, { id: "resolved", label: "Resolved" }],
    rules: [rule("d1", "Escalate urgent", "urgency", "equals", "high", "tag", "escalate"), rule("d2", "Billing tag", "text", "contains", "invoice", "tag", "billing"), rule("d3", "Angry customers to lead", "sentiment", "equals", "negative", "assign", "Support lead"), rule("d4", "Outages investigate", "text", "contains", "outage", "stage", "investigating")],
    leads: [
      L("d-sup-1", "support", "Our dashboard has been down since 9am and the whole sales team is blocked. This is an outage and we need it fixed ASAP.\n\nRegards,\nDana Whitfield\nCedar Analytics — dana@cedar-analytics.example"),
      L("d-sup-2", "support", "I was charged twice on my last invoice. Please refund the duplicate payment. Quite frustrating as this is the second time.\n\nThanks,\nOmar Haddad\nLumen Retail — omar@lumenretail.example"),
      L("d-sup-3", "support", "Hi! How do I add a teammate to my workspace? No rush at all. Love the product!\n\nBest,\nSofia Marin\nMarin Studio — sofia@marinstudio.example"),
      L("d-sup-4", "support", "The CSV export is not working, it just shows an error when I click download. Need it by Friday for a board report.\n\nThanks,\nLiam O'Connor\nHarbor Foods — liam@harborfoods.example"),
      L("d-sup-5", "support", "Please cancel my subscription at the end of the month. Thank you for the great service.\n\nBest,\nNina Petrov\nNP Consulting — nina@npconsulting.example"),
      L("d-sup-6", "support", "This is unacceptable. Third time I'm reporting that password reset emails never arrive. I can't log in and the team deadline is tomorrow.\n\nRegards,\nGeorge Tan\nTan & Co — george@tanco.example"),
      L("d-sup-7", "support", "Quick question: do you support single sign-on with our identity provider? Just exploring for next quarter.\n\nCheers,\nAisha Khan\nBright Labs — aisha@brightlabs.example"),
      L("d-sup-8", "support", "Could you send a copy of last month's invoice to our accounting address? Thanks in advance.\n\nThanks,\nPedro Alves\nAlves Imports — pedro@alvesimports.example"),
    ],
  },
  {
    id: "sales", name: "Sales leads", blurb: "8 inbound enquiries with budgets, demos and partnerships.",
    stages: [{ id: "new", label: "New" }, { id: "contacted", label: "Contacted" }, { id: "proposal", label: "Proposal sent" }, { id: "closed", label: "Closed" }],
    rules: [rule("d1", "Big budgets", "budget", "gte", "10000", "tag", "enterprise"), rule("d2", "Demo requests", "text", "contains", "demo", "tag", "demo-request"), rule("d3", "Hot leads to Contacted", "score", "gte", "70", "stage", "contacted")],
    leads: [
      L("d-sal-1", "lead", "We're a 200-person logistics firm and need a proposal for automating our quoting process. Budget is $45,000 and we'd like to start by next month.\n\nBest,\nHelena Voss\nVoss Freight — helena@vossfreight.example"),
      L("d-sal-2", "lead", "Could we get a demo of the workflow builder? Looking at pricing for a team of 10. Budget around $4k.\n\nThanks,\nRaj Mehta\nPixelNest — raj@pixelnest.example"),
      L("d-sal-3", "lead", "We run a small bakery chain and want a quote for syncing our orders with our accounting. Rough budget $2k.\n\nCheers,\nClara Jones\nSweet Rise Bakery — clara@sweetrise.example"),
      L("d-sal-4", "lead", "Interested in a reseller partnership for our agency network of 30 studios. Happy to collaborate on a co-marketing plan.\n\nBest,\nMarcus Bell\nOrbit Collective — marcus@orbitcollective.example"),
      L("d-sal-5", "lead", "Just browsing, what does your pricing look like for an enterprise rollout? Need a proposal before the end of the quarter, budget $120k.\n\nRegards,\nIngrid Larsen\nNordwind Energy — ingrid@nordwind.example"),
      L("d-sal-6", "lead", "CONGRATULATIONS WINNER! Click here to claim your guaranteed traffic and SEO ranking boost. Crypto offer today only."),
      L("d-sal-7", "lead", "Hello, we'd like to hire you to build an internal tool that tags support emails. Need a quote. Budget is $8,000, deadline by 15 March.\n\nThanks,\nYusuf Demir\nKite Health — yusuf@kitehealth.example"),
      L("d-sal-8", "lead", "Saw your talk last week. Not looking to buy now, but please keep us in mind for next year.\n\nBest,\nEmma Clarke\nClarke Design — emma@clarkedesign.example"),
    ],
  },
  {
    id: "recruiting", name: "Recruiting inbox", blurb: "8 candidate applications and referrals with a hiring pipeline.",
    stages: [{ id: "applied", label: "Applied" }, { id: "screening", label: "Screening" }, { id: "interview", label: "Interview" }, { id: "decided", label: "Decided" }],
    rules: [rule("d1", "Resume received", "text", "contains", "resume", "tag", "candidate"), rule("d2", "Senior roles", "text", "contains", "senior", "tag", "senior"), rule("d3", "Referrals to screening", "text", "contains", "referral", "stage", "screening"), rule("d4", "Recruiter owns offers", "text", "contains", "offer", "assign", "Hiring manager")],
    leads: [
      L("d-rec-1", "lead", "Hello, I'd like to apply for the senior frontend engineer role. I have 8 years of React experience; my resume is attached. Available to start next month.\n\nThanks,\nPriyanka Rao\nPriyanka Rao — priyanka@mail-rao.example"),
      L("d-rec-2", "lead", "Applying for the product designer position. Please find my resume and portfolio link below. Excited about the mission!\n\nBest,\nTheo Martin\nTheo Martin — theo@martin-design.example"),
      L("d-rec-3", "lead", "A referral from Sam on your team: my friend Leila is a strong data engineer and open to new roles. Her resume is attached.\n\nCheers,\nAndre Costa\nCosta Partners — andre@costapartners.example"),
      L("d-rec-4", "lead", "I received an offer from another company and need your answer by Friday. I'm still very interested in the backend role with you.\n\nRegards,\nMei Lin\nMei Lin — mei@linmail.example"),
      L("d-rec-5", "lead", "Is the junior QA position still open? I'm a recent graduate, resume enclosed. Thank you for your time.\n\nThanks,\nBen Ocampo\nBen Ocampo — ben@ocampo.example"),
      L("d-rec-6", "lead", "We're a staffing agency with senior engineers available immediately. Happy to collaborate on a partnership for your open roles.\n\nBest,\nCarla Reyes\nTalentBridge — carla@talentbridge.example"),
      L("d-rec-7", "lead", "Following up on my interview last Tuesday. Could you share the timeline for next steps? I'm still keen on the role.\n\nThanks,\nNoah Fischer\nNoah Fischer — noah@fischer.example"),
      L("d-rec-8", "lead", "Dear hiring team, I am writing to apply for the senior DevOps role. My resume is attached. I can start immediately.\n\nRegards,\nFatima Zahra\nFatima Zahra — fatima@zahra.example"),
    ],
  },
];
