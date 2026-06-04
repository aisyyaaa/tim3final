import { Prisma } from "@backend/db/index";
import { Elysia, t } from "elysia";

export default new Elysia().get(
	"/",
	async ({ query, status }) => {
		const { token } = query;
		if (!token) {
			return status(400, { error: "TOKEN_REQUIRED" });
		}

		const letter = await Prisma.letterInstance.findFirst({
			where: {
				values: {
					path: ["verificationToken"],
					equals: token,
				},
			},
			include: {
				letterType: { select: { name: true, description: true } },
				createdBy: { select: { name: true } },
			},
		});

		if (!letter) {
			return status(404, { error: "NOT_FOUND" });
		}

		const values = letter.values as Record<string, unknown> | null ?? {};
		return {
			valid: true,
			letter: {
				id: letter.id,
				nomorSurat: (values.nomorSurat as string | undefined) ?? null,
				status: letter.status,
				letterType: letter.letterType?.name ?? null,
				applicantName: letter.createdBy?.name ?? null,
				createdAt: letter.createdAt,
			},
		};
	},
	{
		query: t.Object({
			token: t.Optional(t.String()),
		}),
	},
);
