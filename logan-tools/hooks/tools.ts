// The Logan AI prototypes, as published artifacts. `portalId` is the app's id
// in the Logan AI Staff Portal's catalogue, which its Auto improve switches
// are kept under; an app without one is not in that catalogue, so the
// scheduled improver never sees it.
export type Tool = { name: string; url: string; portalId?: string }

export const LOGAN_TOOLS: readonly Tool[] = [
  { name: 'Ask Logan', url: 'https://claude.ai/artifact/LMaG8Nq3nCcouLiY5Rw9bg', portalId: 'LCC-29' },
  { name: 'Logan AI Staff Portal', url: 'https://claude.ai/artifact/EVgVLiq8qzmV6D9q7CHZxY' },
  { name: 'Logan AI for SharePoint', url: 'https://claude.ai/artifact/KyTaib4ZAxz3doC9UFkZ1v', portalId: 'LCC-27' },
  { name: 'Logan AI Ideas', url: 'https://claude.ai/artifact/CpXHpjnAjtyX2Ercn6Ao2f', portalId: 'AI-IDEAS' },
  { name: 'AI Knowledge Cleaner', url: 'https://claude.ai/artifact/L7f8CrGJRcqMBfr9Knrfjd', portalId: 'LCC-28' },
  { name: 'AI Privacy Shield', url: 'https://claude.ai/artifact/BrGeJn9tZ64jxpkGEufzu8', portalId: 'LCC-26' },
  { name: 'Bin Contamination Spotter', url: 'https://claude.ai/artifact/NAiKHCGW8QT7wvMmfUMw7S', portalId: 'LCC-17' },
  { name: 'Call Reasons Analyser', url: 'https://claude.ai/artifact/LypHTrJVZY1Grkrm3z2mGL', portalId: 'LCC-06' },
  { name: 'City Planner AI', url: 'https://claude.ai/artifact/54e9rezansAAxN8ARCqrdq', portalId: 'LCC-19' },
  { name: 'Community Benefit Fund Checker', url: 'https://claude.ai/artifact/EQqM2NpqUit33ikJ8yWw2A', portalId: 'LCC-15' },
  { name: 'Community Language Answers', url: 'https://claude.ai/artifact/HfcMsahsw6SH5FFNKcwYRT', portalId: 'LCC-24' },
  { name: 'DA Conditions Drafter', url: 'https://claude.ai/artifact/NczVaS7UBNUfjtBGqjtVeh' },
  { name: 'Damage Claim Packs', url: 'https://claude.ai/artifact/3CShKvTVAYEKxXgeAvU1cV', portalId: 'LCC-10' },
  { name: 'Divisional Enquiry Matcher', url: 'https://claude.ai/artifact/8WojhoWwLfQekBWZwUf77f', portalId: 'LCC-05' },
  { name: 'Dog Attack Case Files', url: 'https://claude.ai/artifact/WZfxHTsrgBunxoqQhcinUv', portalId: 'LCC-11' },
  { name: 'Dumping Camera Clip Finder', url: 'https://claude.ai/artifact/KnirUwAj8psDkf9r9wb2de', portalId: 'LCC-16' },
  { name: 'Dumping Report Triage', url: 'https://claude.ai/artifact/1pewbAaCH29wJeUkihJwUs', portalId: 'LCC-01' },
  { name: 'Flood Request Triage', url: 'https://claude.ai/artifact/FfqFCCWaSLw1NBogzmGH8Y', portalId: 'LCC-09' },
  { name: 'Logan Plan Submissions Analyser', url: 'https://claude.ai/artifact/LD53tgdXqEsYt5jiquLTEk' },
  { name: 'Logan Property Explainer', url: 'https://claude.ai/artifact/BD9jcUTKPwdNL5qj4qPd7r' },
  { name: 'Offset Tree Survival Counter', url: 'https://claude.ai/artifact/G4tdK6uK7xKbxBFRPKV1fp', portalId: 'LCC-18' },
  { name: 'Pre-lodgement Site Brief', url: 'https://claude.ai/artifact/LKDWzsAX4yHBdKCrGXnU69' },
  { name: 'Rates Help Finder', url: 'https://claude.ai/artifact/WCWzZxJokoqVjTubzuZKVV', portalId: 'LCC-22' },
  { name: 'Red Lid Rollout Helper', url: 'https://claude.ai/artifact/CrcQ7Fg6DusmHRrNwKcReh', portalId: 'LCC-02' },
  { name: 'Road Defect Sorter', url: 'https://claude.ai/artifact/JZic1cSEtUhrah3XBELGxy', portalId: 'LCC-20' },
  { name: 'Roadworks Notice Writer', url: 'https://claude.ai/artifact/Sg238LXZ14TVSHkEVcSFJp', portalId: 'LCC-12' },
  { name: 'Water Leak Bill Reviewer', url: 'https://claude.ai/artifact/Qgpcr3jZTCbBcwN73UzgFe', portalId: 'LCC-13' },
  { name: 'Web PDF Accessibility Fixer', url: 'https://claude.ai/artifact/4AgZpchNWXpzVz8XCg76mW', portalId: 'LCC-14' },
  { name: 'Who Looks After This?', url: 'https://claude.ai/artifact/TbB7oHGsraMwHSvhQrC73y', portalId: 'LCC-21' },
  { name: 'Wildlife Hotspot Watch', url: 'https://claude.ai/artifact/L18srbrR2xGHJqSRMJXmKy', portalId: 'LCC-23' },
]
