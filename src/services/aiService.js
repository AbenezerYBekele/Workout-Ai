import { getGenerativeModel } from 'firebase/ai';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { ai, db } from './firebase';
import { mealPlanSchema, workoutPlanSchema } from './ai/schemas';
import { parseMealPlan, parseWorkoutPlan } from './ai/parse';
import {
  buildCoachSystemInstruction,
  buildMealPlanPrompt,
  buildWorkoutPrompt,
  toChatHistory,
} from './ai/prompts';

/**
 * All Gemini calls go through Firebase AI Logic: the Gemini API key lives on
 * Firebase's proxy, never in the app bundle, and requests are tied to this
 * Firebase project (protect them further with App Check before launch).
 */
export const MODEL_NAME = 'gemini-3.1-flash-lite';

function jsonModel(responseSchema, systemInstruction) {
  return getGenerativeModel(ai, {
    model: MODEL_NAME,
    systemInstruction,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema,
      temperature: 0.7,
    },
  });
}

/**
 * Generates a workout plan, validates it, and saves it as
 * users/{uid}/workouts/current_plan. Returns the saved plan.
 */
export async function generateWorkoutPlan(uid, userProfile) {
  const model = jsonModel(
    workoutPlanSchema,
    'You are an expert certified strength and conditioning coach.'
  );
  const result = await model.generateContent(buildWorkoutPrompt(userProfile));
  const plan = parseWorkoutPlan(result.response.text());

  await setDoc(doc(db, 'users', uid, 'workouts', 'current_plan'), {
    ...plan,
    model: MODEL_NAME,
    createdAt: serverTimestamp(),
  });
  return plan;
}

/**
 * Generates a one-day meal plan, validates it, and saves it as
 * users/{uid}/meals/current_plan. Returns the saved plan.
 */
export async function generateMealPlan(uid, userProfile) {
  const model = jsonModel(mealPlanSchema, 'You are an expert registered sports dietitian.');
  const result = await model.generateContent(buildMealPlanPrompt(userProfile));
  const plan = parseMealPlan(result.response.text());

  await setDoc(doc(db, 'users', uid, 'meals', 'current_plan'), {
    ...plan,
    model: MODEL_NAME,
    createdAt: serverTimestamp(),
  });
  return plan;
}

/**
 * Sends `message` to the coach with the prior conversation as context.
 * @param {string} message - the new user message
 * @param {object} userProfile
 * @param {{sender: 'ai'|'user', text: string}[]} previousMessages - excluding `message`
 */
export async function askCoach(message, userProfile, previousMessages = []) {
  const model = getGenerativeModel(ai, {
    model: MODEL_NAME,
    systemInstruction: buildCoachSystemInstruction(userProfile),
  });
  const chat = model.startChat({ history: toChatHistory(previousMessages) });
  const result = await chat.sendMessage(message);
  return result.response.text().trim();
}
