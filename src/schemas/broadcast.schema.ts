import { z } from "zod";

/** Mirrors `BroadcastAudience` from broadcastService. */
export const broadcastAudienceSchema = z.enum([
  "ALL",
  "USERS",
  "SHOP_ADMINS",
  "OPERATION_ADMINS",
  "SINGLE_USER",
  "SINGLE_SHOP",
  "USER_GROUP",
  "SHOP_GROUP",
  "MULTI_USER",
  "MULTI_SHOP",
  "AREA",
  "SHOP_RADIUS",
]);

const optionalId = z.number().int().positive().optional();
const idList = z.array(z.number().int().positive()).optional();

/**
 * Compose-broadcast form. `maxLength` values match the Title (200) and Message
 * (2000) inputs on the Broadcast page. SINGLE_USER / SINGLE_SHOP require their
 * matching target id, enforced in `superRefine`.
 */
export const broadcastFormSchema = z
  .object({
    audience: broadcastAudienceSchema,
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title must be 200 characters or fewer"),
    message: z
      .string()
      .trim()
      .max(2000, "Message must be 2000 characters or fewer"),
    targetUserId: optionalId,
    targetShopId: optionalId,
    targetUserIds: idList,
    targetShopIds: idList,
    targetDistrictIds: idList,
    /** Whole district, a preset kilometre distance, or a custom number. */
    radiusMode: z.enum(["district", "5", "10", "15", "20", "custom"]).optional(),
    customRadiusKm: z.number().optional(),
    /** Kilometres from the selected shop. Defaults to 6 in the form. */
    shopRadiusKm: z.number().optional(),
    /** How the image is shown. Ignored when no image is attached. */
    imageLayout: z.enum(["CARD", "FULL"]).optional(),
    sendMode: z.enum(["now", "schedule"]),
    scheduledAt: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.audience === "SINGLE_USER" && values.targetUserId == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetUserId"],
        message: "Please select a user",
      });
    }
    if (values.audience === "SINGLE_SHOP" && values.targetShopId == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetShopId"],
        message: "Please select a shop",
      });
    }
    if (values.audience === "MULTI_USER" && !values.targetUserIds?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetUserIds"],
        message: "Please select at least one user",
      });
    }
    if (values.audience === "MULTI_SHOP" && !values.targetShopIds?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetShopIds"],
        message: "Please select at least one shop",
      });
    }
    if (values.audience === "AREA" && !values.targetDistrictIds?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetDistrictIds"],
        message: "Please select at least one district",
      });
    }
    if (values.audience === "SHOP_RADIUS" && values.targetShopId == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetShopId"],
        message: "Please select a shop",
      });
    }
    if (values.audience === "SHOP_RADIUS") {
      const km = values.shopRadiusKm;
      if (km == null || Number.isNaN(km) || km < 1 || km > 100 || !Number.isInteger(km)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["shopRadiusKm"],
          message: "Enter a whole number from 1 to 100",
        });
      }
    }
    if (values.audience === "AREA" && values.radiusMode === "custom") {
      const km = values.customRadiusKm;
      if (km == null || Number.isNaN(km) || km < 1 || km > 100 || !Number.isInteger(km)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["customRadiusKm"],
          message: "Enter a whole number from 1 to 100",
        });
      }
    }
    if (values.sendMode === "schedule") {
      const raw = values.scheduledAt?.trim();
      if (!raw) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["scheduledAt"],
          message: "Please choose a send time",
        });
      } else {
        const when = new Date(raw);
        if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now() + 30_000) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["scheduledAt"],
            message: "Schedule time must be at least 30 seconds in the future",
          });
        }
      }
    }
  });

export type BroadcastAudienceValue = z.infer<typeof broadcastAudienceSchema>;
export type BroadcastFormValues = z.infer<typeof broadcastFormSchema>;
