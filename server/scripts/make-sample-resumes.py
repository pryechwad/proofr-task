"""Generates FICTIONAL sample resumes (PDF + DOCX) used for testing the parser. Not a real person."""
import sys, os
from docx import Document
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

out = sys.argv[1]
LINES = [
 ("h", "Aarav Mehta"),
 ("p", "Full-stack developer · Pune, India"),
 ("p", "aarav.mehta.sample@example.com | +91 98765 43210 | github.com/aarav-sample"),
 ("s", "Summary"),
 ("p", "Final-year computer science student who builds payment and developer-tooling products with React, Node.js and PostgreSQL."),
 ("s", "Education"),
 ("p", "IIT Roorkee | B.Tech in Computer Science | 2022 - 2026"),
 ("s", "Experience"),
 ("p", "Software Engineering Intern | Flipkart | May 2025 - Jul 2025"),
 ("b", "Built a React dashboard for seller payouts used by the payments operations team."),
 ("b", "Wrote Node.js and Go microservices with PostgreSQL for reconciliation of UPI transactions."),
 ("p", "Backend Developer Intern at Smallbatch Labs | Jan 2025 - Apr 2025"),
 ("b", "Designed REST APIs and automated testing with Jest and Playwright."),
 ("s", "Skills"),
 ("p", "Languages: TypeScript, JavaScript, Python, Go, SQL"),
 ("p", "Frameworks: React, Node.js, Express, Next.js, Tailwind CSS"),
 ("p", "Tools: PostgreSQL, Redis, Docker, AWS, Git, Kubernetes"),
 ("s", "Projects"),
 ("p", "PayLens - UPI expense analytics app"),
 ("b", "A React and Node.js app that categorises UPI payments and visualises monthly spending; 300 users."),
 ("p", "APIwatch - API monitoring CLI"),
 ("b", "Open source tool in TypeScript that runs API test collections on a schedule and alerts on failures."),
 ("s", "Achievements"),
 ("b", "Smart India Hackathon 2024 finalist"),
 ("b", "Top 5% in Google Kick Start 2023"),
 ("s", "Interests"),
 ("p", "Fintech, developer tools, open source, chess"),
]
doc = Document()
for kind, text in LINES:
    if kind == "h": doc.add_heading(text, 0)
    elif kind == "s": doc.add_heading(text, 1)
    elif kind == "b": doc.add_paragraph(text, style="List Bullet")
    else: doc.add_paragraph(text)
doc.save(os.path.join(out, "sample-resume-aarav-mehta.docx"))

c = canvas.Canvas(os.path.join(out, "sample-resume-aarav-mehta.pdf"), pagesize=A4)
y = 800
for kind, text in LINES:
    if kind == "h": c.setFont("Helvetica-Bold", 18)
    elif kind == "s": y -= 6; c.setFont("Helvetica-Bold", 12)
    else: c.setFont("Helvetica", 10)
    c.drawString(50 if kind != "b" else 62, y, ("• " + text) if kind == "b" else text)
    y -= 22 if kind == "h" else 15
c.save()
print("ok")
