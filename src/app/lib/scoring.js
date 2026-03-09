// ============================================================
// Scoring Algorithm for BA Hiring System
// ============================================================

import { mockRegionalScores, mockJobs } from "./mockData";

/**
 * Calculate a hiring score based on quiz answers, experience, and interview completion.
 * 
 * @param {Object} params
 * @param {Array<number>} params.quizAnswers - Array of weight values from the behavioral quiz
 * @param {Object} params.experience - Work experience data
 * @param {boolean} params.interviewCompleted - Whether the phone interview was completed
 * @param {boolean} params.hasResume - Whether the candidate uploaded a resume
 * @returns {Object} Score breakdown and job suggestions
 */
export function calculateHiringScore({ quizAnswers, experience, interviewCompleted, hasResume }) {
  // 1. Quiz Score (max 50 points, since each question max weight is 5, 10 questions)
  const maxQuizScore = 50;
  const rawQuizScore = quizAnswers.reduce((sum, w) => sum + w, 0);
  const quizPercentage = (rawQuizScore / maxQuizScore) * 100;

  // 2. Experience Score (max 25 points)
  let experienceScore = 0;
  if (experience) {
    const totalYears = experience.reduce((sum, exp) => sum + (parseInt(exp.years) || 0), 0);
    experienceScore = Math.min(totalYears * 5, 15); // up to 15 for years
    if (experience.length >= 2) experienceScore += 5; // multiple roles bonus
    if (experience.some(e => e.title?.toLowerCase().includes("ambassador"))) experienceScore += 5; // relevant title bonus
  }
  const experiencePercentage = (experienceScore / 25) * 100;

  // 3. Interview Score (max 15 points)
  const interviewScore = interviewCompleted ? 15 : 0;
  const interviewPercentage = interviewCompleted ? 100 : 0;

  // 4. Resume Bonus (max 10 points)
  const resumeScore = hasResume ? 10 : 0;

  // Total
  const totalScore = rawQuizScore + experienceScore + interviewScore + resumeScore;
  const maxTotal = maxQuizScore + 25 + 15 + 10;
  const overallPercentage = Math.round((totalScore / maxTotal) * 100);

  // Regional comparison (pick a random region for demo)
  const regions = Object.keys(mockRegionalScores);
  const userRegion = regions[Math.floor(Math.random() * regions.length)];
  const regionalData = mockRegionalScores[userRegion];
  const percentile = overallPercentage > regionalData.avgScore
    ? Math.min(Math.round(((overallPercentage - regionalData.avgScore) / (100 - regionalData.avgScore)) * 50 + 50), 99)
    : Math.max(Math.round((overallPercentage / regionalData.avgScore) * 50), 5);

  // Job suggestions (sort by match and filter top 4)
  const suggestedJobs = mockJobs
    .map((job) => ({
      ...job,
      match: Math.min(Math.round(overallPercentage * (job.match / 100) + Math.random() * 5), 99),
    }))
    .sort((a, b) => b.match - a.match)
    .slice(0, 4);

  return {
    overall: overallPercentage,
    breakdown: {
      quiz: { score: rawQuizScore, max: maxQuizScore, percentage: Math.round(quizPercentage) },
      experience: { score: experienceScore, max: 25, percentage: Math.round(experiencePercentage) },
      interview: { score: interviewScore, max: 15, percentage: Math.round(interviewPercentage) },
      resume: { score: resumeScore, max: 10, percentage: hasResume ? 100 : 0 },
    },
    regional: {
      region: userRegion,
      avgScore: regionalData.avgScore,
      totalBAs: regionalData.totalBAs,
      percentile,
    },
    suggestedJobs,
  };
}
