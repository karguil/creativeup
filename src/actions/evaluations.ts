"use server";

import { 
  getFragmentedQuestionnaire as getFragmentedQuestionnaireService, 
  type QuestionnaireItemDTO 
} from "@/lib/services/evaluationsService";

export type { QuestionnaireItemDTO };

export async function getFragmentedQuestionnaire(
  evaluatorId: string, 
  limitItems: number = 5
) {
  return getFragmentedQuestionnaireService(evaluatorId, limitItems);
}

