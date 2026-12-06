function missingProfileFields(profile) {
  if (!profile) return ["profile"];
  const required = ["full_name", "country", "sport", "position", "graduation_year"];
  const missing = required.filter(field => !profile[field]);
  if (profile.gpa == null && !profile.academic_context?.trim()) missing.push("academic details");
  return missing;
}

function coachGreeting(name) {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `Coach ${parts.at(-1)}` : `Coach ${name.trim()}`;
}

function academicLine(profile) {
  if (profile.gpa != null) return `I currently hold a ${Number(profile.gpa).toFixed(2)} GPA.`;
  return `My academic focus is ${profile.academic_context.trim()}.`;
}

function createOutreachDraft(profile, coach) {
  const subject = `${profile.full_name} | ${profile.sport} prospect | ${profile.graduation_year}`;
  const body = [
    `Hello ${coachGreeting(coach.name)},`,
    "",
    `My name is ${profile.full_name}. I am a ${profile.country} ${profile.sport} ${profile.position} prospect graduating in ${profile.graduation_year}. ${academicLine(profile)}`,
    "",
    `I am interested in learning more about ${coach.college} and its ${coach.sport} program. I would appreciate the opportunity to introduce myself and learn whether my background could be a fit for your program.`,
    "",
    "I have attached my recruiting PDF for your review.",
    "",
    "Thank you for your time,",
    profile.full_name
  ].join("\n");

  return { subject, body };
}

module.exports = { missingProfileFields, createOutreachDraft };
