import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET - fetch the latest profile
export async function GET() {
  try {
    const profile = await db.profile.findFirst({
      include: { experiences: true, educations: true, skills: true },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Profile GET error:", error);
    return NextResponse.json({ error: "获取 Profile 失败" }, { status: 500 });
  }
}

// POST - create or update profile
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, experiences, educations, skills, ...profileData } = body;

    let profile;
    if (id) {
      // Delete existing relations for clean update
      await db.experience.deleteMany({ where: { profileId: id } });
      await db.education.deleteMany({ where: { profileId: id } });
      await db.skill.deleteMany({ where: { profileId: id } });

      profile = await db.profile.update({
        where: { id },
        data: {
          ...profileData,
          experiences: {
            create: experiences?.map((e: Record<string, unknown>, i: number) => ({
              company: (e.company as string) || "",
              title: (e.title as string) || "",
              startDate: (e.startDate as string) || "",
              endDate: e.endDate as string | null,
              current: (e.current as boolean) || false,
              description: (e.description as string) || "",
              bullets: JSON.stringify(e.bullets || []),
              highlights: JSON.stringify(e.highlights || []),
              order: i,
            })),
          },
          educations: educations?.map((e: Record<string, unknown>, i: number) => ({
            school: (e.school as string) || "",
            degree: (e.degree as string) || "",
            major: (e.major as string) || "",
            startDate: (e.startDate as string) || "",
            endDate: e.endDate as string | null,
            current: (e.current as boolean) || false,
            order: i,
          })),
          skills: skills?.map((s: Record<string, unknown>) => ({
            name: (s.name as string) || "",
            level: (s.level as string) || "intermediate",
            category: (s.category as string) || "other",
          })),
        },
        include: { experiences: true, educations: true, skills: true },
      });
    } else {
      profile = await db.profile.create({
        data: {
          ...profileData,
          name: profileData.name || "未命名",
          experiences: {
            create: experiences?.map((e: Record<string, unknown>, i: number) => ({
              company: (e.company as string) || "",
              title: (e.title as string) || "",
              startDate: (e.startDate as string) || "",
              endDate: e.endDate as string | null,
              current: (e.current as boolean) || false,
              description: (e.description as string) || "",
              bullets: JSON.stringify(e.bullets || []),
              highlights: JSON.stringify(e.highlights || []),
              order: i,
            })),
          },
          educations: educations?.map((e: Record<string, unknown>, i: number) => ({
            school: (e.school as string) || "",
            degree: (e.degree as string) || "",
            major: (e.major as string) || "",
            startDate: (e.startDate as string) || "",
            endDate: e.endDate as string | null,
            current: (e.current as boolean) || false,
            order: i,
          })),
          skills: skills?.map((s: Record<string, unknown>) => ({
            name: (s.name as string) || "",
            level: (s.level as string) || "intermediate",
            category: (s.category as string) || "other",
          })),
        },
        include: { experiences: true, educations: true, skills: true },
      });
    }

    return NextResponse.json(profile, { status: 201 });
  } catch (error) {
    console.error("Profile POST error:", error);
    return NextResponse.json({ error: "保存 Profile 失败" }, { status: 500 });
  }
}
