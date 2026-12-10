// Sample data: a made-up student and made-up companies (every address is on a reserved .example domain),
// so the page can be tried before entering anything real. One draft is planted with problems to show the checker.

import { cleanStore } from './store.js';
import { addDays } from './log.js';
import { composeAll } from './draft.js';

export function sampleStore(today) {
  const raw = {
    version: 1, sample: true,
    profile: {
      name: 'Sam Rivera', location: 'Richardson, TX 75080', radius: 'Within 25 miles of Richardson, TX (DFW)',
      area: 'Dallas, Plano, Frisco, Irving, Addison, Allen, Carrollton', arrangement: ['onsite', 'hybrid'],
      titles: 'Software Engineer Intern, Backend Engineer Intern', industries: 'FinTech, Logistics, Healthcare Tech',
      size: 'Series B+ startups, mid-market', links: 'https://sam-rivera.example.com', availability: 'Tue–Thu 10am–3pm CT',
    },
    resume: {
      valueProp: 'Backend-leaning CS student who builds data pipelines and APIs that make systems faster and cheaper to run',
      proofs: [
        { id: 'p-fraud', label: 'Fraud alert pipeline', action: 'Built a real-time fraud alert pipeline for a student fintech lab',
          result: 'a 32% drop in false positives across 40,000 test transactions', tools: 'Python and Kafka' },
        { id: 'p-api', label: 'Shipment tracking API', action: 'Rewrote a shipment tracking API during my internship',
          result: 'p95 latency falling from 900 ms to 240 ms', tools: 'Node.js, PostgreSQL and Redis' },
        { id: 'p-clinic', label: 'Clinic scheduling app', action: 'Led a 4-person team building a clinic scheduling app',
          result: 'no-shows down 18% in a 6-week pilot', tools: 'React and Flask' },
      ],
      skills: 'Languages: Python, JavaScript, SQL, Java\nSystems: Kafka, PostgreSQL, Redis, Docker, AWS',
      history: [
        'Software Engineering Intern, Lone Star Freight (Irving, TX), May–Aug 2026',
        '- Rewrote the shipment tracking API (Node.js, PostgreSQL, Redis): p95 latency from 900 ms to 240 ms.',
        '',
        'Student Fintech Lab, backend lead, 2025–present',
        '- Built a real-time fraud alert pipeline (Python, Kafka): 32% fewer false positives on 40,000 test transactions.',
        '',
        'B.S. Computer Science, expected May 2028',
      ].join('\n'),
    },
    voice: {
      tone: 'Direct, warm, peer-to-peer, confident without arrogance',
      structure: 'Short to medium sentences. Conversational, not academic.',
      signoff: 'Best,',
      samples: 'Hey Dana, thanks for the walkthrough today. I pushed the retry fix this afternoon, so the queue should stop backing up. Happy to pair on the alerting piece Thursday if that helps.',
    },
    targets: [],
  };
  const store = cleanStore(raw);
  const base = {
    trigger: '', source: '', need: '', proofId: '', subject: '', body: '', followup: '', verified: false,
    created: new Date().toISOString(), updated: new Date().toISOString(),
  };
  const drafted = {
    ...base, id: 's-bluebonnet', company: 'Bluebonnet Pay', name: 'Jordan Lee', title: 'Technical Recruiter', location: 'Frisco, TX',
    contact: 'jordan.lee@bluebonnetpay.example', role: 'Software Engineer Intern', need: 'real-time payments infrastructure',
    trigger: 'Software Engineer Intern (Payments) posting, opened this week', source: 'https://jobs.example.com/bluebonnet-pay/swe-intern',
    status: 'drafted', date: today,
  };
  Object.assign(drafted, composeAll(store, drafted));
  const sent = {
    ...base, id: 's-trinity', company: 'Trinity Freight Labs', name: 'Priya Raman', title: 'Talent Acquisition Partner', location: 'Irving, TX',
    contact: 'praman@trinityfreight.example', role: 'Backend Engineer Intern', need: 'shipment tracking',
    trigger: 'New Irving engineering office announced last month', source: 'https://news.example.com/trinity-freight-irving',
    proofId: 'p-api', status: 'sent', sentOn: addDays(today, -5), date: addDays(today, -5),
    subject: 'Backend intern (Richardson) — tracking APIs',
    body: [
      'Hi Priya,',
      'Congrats on the new Irving office. I saw Trinity Freight Labs is hiring a Backend Engineer Intern, and I\'m based in Richardson, about 20 minutes away.',
      'This summer I rewrote a shipment tracking API with Node.js, PostgreSQL and Redis, and p95 latency fell from 900 ms to 240 ms. Shipment tracking is exactly what your team is building.',
      'Open to a quick 10-minute chat next week to see if my background fits what you need?',
    ].join('\n\n'),
    followup: 'Hi Priya, one more thing that might help: I also built a real-time fraud alert pipeline in Python and Kafka that cut false positives 32%. Code and write-ups are at https://sam-rivera.example.com',
  };
  const replied = {
    ...base, id: 's-cedar', company: 'Cedar Hollow Health', name: 'Marcus Webb', title: 'Engineering Manager', location: 'Dallas, TX',
    contact: 'mwebb@cedarhollowhealth.example', role: 'Software Engineer Intern', need: 'patient scheduling',
    trigger: 'Series B announced to expand patient scheduling', source: 'https://news.example.com/cedar-hollow-series-b',
    proofId: 'p-clinic', status: 'replied', sentOn: addDays(today, -12), followedOn: addDays(today, -8), date: addDays(today, -12),
  };
  Object.assign(replied, composeAll(store, replied));
  const planted = {
    ...base, id: 's-prairie', company: 'Prairie Robotics', name: 'Alex Kim', title: 'Recruiting Lead', location: 'Austin, TX',
    contact: 'careers@prairierobotics.example', role: 'Software Engineer Intern', need: 'warehouse robot fleet software',
    trigger: 'Imported from an agent run', status: 'drafted', date: today, proofId: 'p-fraud',
    subject: 'QUICK QUESTION about internships!',
    body: [
      'Hi Alex,',
      'I hope this email finds you well. I am writing to express my interest in any opportunity at Prairie Robotics, because I am a passionate self-starter who is excited about robotics, fleet software, autonomy, and the kind of cutting-edge work your dynamic team is known for across the industry.',
      'At school I built a fraud alert pipeline in Python and Kafka that cut false positives by 50%, and I also have deep experience with Kubernetes and Rust.',
      'I look forward to hearing from you about scheduling an interview.',
    ].join('\n\n'),
    followup: 'Hi Alex, just following up on my previous email. Bumping this to the top of your inbox.',
  };
  store.targets = [drafted, sent, replied, planted].map((t) => ({ ...t }));
  return cleanStore(store);
}
