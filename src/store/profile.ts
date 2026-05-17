import { create } from "zustand";
import type { Experience, Education, Skill } from "@/types";

interface ProfileState {
  // Basic info
  name: string;
  title: string;
  phone: string;
  email: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  // Structured data
  experiences: Experience[];
  educations: Education[];
  skills: Skill[];
  // Loading states
  isPolishing: boolean;
  polishError: string | null;
  // Actions
  setField: (field: string, value: string) => void;
  addExperience: (exp: Experience) => void;
  updateExperience: (id: string, exp: Partial<Experience>) => void;
  removeExperience: (id: string) => void;
  addEducation: (edu: Education) => void;
  updateEducation: (id: string, edu: Partial<Education>) => void;
  removeEducation: (id: string) => void;
  addSkill: (skill: Skill) => void;
  updateSkill: (id: string, skill: Partial<Skill>) => void;
  removeSkill: (id: string) => void;
  setPolishing: (v: boolean) => void;
  setPolishError: (e: string | null) => void;
  reset: () => void;
}

const initialState = {
  name: "",
  title: "",
  phone: "",
  email: "",
  location: "",
  linkedin: "",
  website: "",
  summary: "",
  experiences: [] as Experience[],
  educations: [] as Education[],
  skills: [] as Skill[],
  isPolishing: false,
  polishError: null as string | null,
};

export const useProfileStore = create<ProfileState>((set) => ({
  ...initialState,
  setField: (field, value) => set((s) => ({ ...s, [field]: value })),
  addExperience: (exp) =>
    set((s) => ({ experiences: [...s.experiences, exp] })),
  updateExperience: (id, exp) =>
    set((s) => ({
      experiences: s.experiences.map((e) => (e.id === id ? { ...e, ...exp } : e)),
    })),
  removeExperience: (id) =>
    set((s) => ({ experiences: s.experiences.filter((e) => e.id !== id) })),
  addEducation: (edu) =>
    set((s) => ({ educations: [...s.educations, edu] })),
  updateEducation: (id, edu) =>
    set((s) => ({
      educations: s.educations.map((e) => (e.id === id ? { ...e, ...edu } : e)),
    })),
  removeEducation: (id) =>
    set((s) => ({ educations: s.educations.filter((e) => e.id !== id) })),
  addSkill: (skill) =>
    set((s) => ({ skills: [...s.skills, skill] })),
  updateSkill: (id, skill) =>
    set((s) => ({
      skills: s.skills.map((sk) => (sk.id === id ? { ...sk, ...skill } : sk)),
    })),
  removeSkill: (id) =>
    set((s) => ({ skills: s.skills.filter((sk) => sk.id !== id) })),
  setPolishing: (v) => set({ isPolishing: v }),
  setPolishError: (e) => set({ polishError: e }),
  reset: () => set(initialState),
}));
