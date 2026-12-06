function missingFields(profile) {
  if (!profile) return ["profile"];
  const required = ["full_name", "sport", "position", "country", "graduation_year"];
  const missing = required.filter(key => !profile[key]);
  if (profile.gpa == null && !profile.academic_context?.trim()) missing.push("academic details");
  return missing;
}

const LAYOUTS = new Set(["classic", "coach-ready"]);

function isLayout(value) {
  return typeof value === "string" && LAYOUTS.has(value);
}

function writeClassicPdf(doc, profile) {
  doc.info.Title = `${profile.full_name} | Recruiting Profile`;
  doc.info.Author = "GlobalRecruit Hub";
  doc.fontSize(11).fillColor("#156D99").text("GLOBALRECRUIT HUB", { characterSpacing: 1 });
  doc.moveDown(0.7).fontSize(25).fillColor("#142D48").text(profile.full_name);
  doc.moveDown(0.2).fontSize(13).fillColor("#35495D").text(`${profile.sport} | ${profile.position}`);
  doc.moveDown(1.2);
  const detail = (label, value) => {
    if (value == null || value === "") return;
    doc.fontSize(10).fillColor("#567086").text(label.toUpperCase());
    doc.fontSize(13).fillColor("#142D48").text(String(value));
    doc.moveDown(0.6);
  };
  detail("Country", profile.country);
  detail("Graduation or enrollment year", profile.graduation_year);
  detail("Academic context", profile.academic_context);
  detail("GPA (4.0 scale)", profile.gpa);
  detail("Achievements", profile.achievements);
  if (profile.highlight_url) {
    doc.fontSize(10).fillColor("#567086").text("HIGHLIGHTS");
    doc.fontSize(12).fillColor("#156D99").text(profile.highlight_url, { link: profile.highlight_url, underline: true });
  }
}

function writeCoachReadyPdf(doc, profile) {
  doc.info.Title = `${profile.full_name} | Coach-ready Recruiting Profile`;
  doc.info.Author = "GlobalRecruit Hub";
  doc.fontSize(10).fillColor("#156D99").text("ATHLETE RECRUITING PROFILE", { characterSpacing: 1.3 });
  doc.moveDown(0.4).fontSize(27).fillColor("#142D48").text(profile.full_name);
  doc.moveDown(0.2).fontSize(13).fillColor("#35495D").text(`${profile.position} | ${profile.sport}`);
  doc.moveDown(1);

  const section = (title, content) => {
    if (!content.length) return;
    doc.fontSize(11).fillColor("#156D99").text(title.toUpperCase(), { characterSpacing: 0.6 });
    doc.moveDown(0.25).fontSize(12).fillColor("#142D48");
    for (const item of content) doc.text(item);
    doc.moveDown(0.8);
  };

  section("Athlete snapshot", [
    `Sport: ${profile.sport}`,
    `Position: ${profile.position}`,
    `Country: ${profile.country}`,
    `Graduation or enrollment year: ${profile.graduation_year}`
  ]);
  section("Academics", [
    profile.gpa != null ? `GPA (4.0 scale): ${profile.gpa}` : null,
    profile.academic_context ? `Academic context: ${profile.academic_context}` : null
  ].filter(Boolean));
  section("Achievements", profile.achievements ? [profile.achievements] : []);
  if (profile.highlight_url) {
    doc.fontSize(11).fillColor("#156D99").text("HIGHLIGHTS", { characterSpacing: 0.6 });
    doc.moveDown(0.25).fontSize(12).fillColor("#156D99")
      .text(profile.highlight_url, { link: profile.highlight_url, underline: true });
  }
}

function writePdf(doc, profile, layout = "classic") {
  if (layout === "coach-ready") writeCoachReadyPdf(doc, profile);
  else writeClassicPdf(doc, profile);
  doc.end();
}

module.exports = { missingFields, isLayout, writePdf };
