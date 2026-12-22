import { useEffect, useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    Order, OrderStatus, ORDER_STATUSES, UpdateOrderStatusPayload,
} from "@/services/orderService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Bike, CheckCircle2, Copy, LifeBuoy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
    useApproveCompanyPaymentMutation,
    useDispatchLalamoveMutation,
    useUpdateOrderStatusMutation,
} from "@/hooks/orders/useOrders";
import { orderAddressText } from "./order-format";
import {
    orderStatusActionSchema,
    orderStatusActionDefaults,
    OrderStatusActionValues,
} from "@/schemas/order-status-action.schema";
import { DriverPicker } from "./DriverPicker";

interface Props {
    order: Order;
}

/** SuperAdmin order status-change form (validated with zod / react-hook-form). */
export function OrderStatusActionCard({ order }: Props) {
    const updateStatus = useUpdateOrderStatusMutation(String(order.id));
    const approveCompanyPayment = useApproveCompanyPaymentMutation(String(order.id));
    const dispatchLalamove = useDispatchLalamoveMutation(String(order.id));
    const [manualNote, setManualNote] = useState("");

    const {
        control,
        register,
        handleSubmit,
        reset,
        setValue,
        getValues,
        formState: { errors },
    } = useForm<OrderStatusActionValues>({
        resolver: zodResolver(orderStatusActionSchema),
        defaultValues: orderStatusActionDefaults,
    });

    const status = useWatch({ control, name: "status" });

    const isFreeDelivery =
        order.isFreeDelivery === true ||
        String(order.displayDeliveryFee ?? "").toUpperCase() === "FREE" ||
        String(order.estimatedDeliveryFeeLabel ?? "").toUpperCase() === "FREE";
    const isVerifiedShop = Boolean(order.isVerified || order.isVerifiedShop);
    const isPickupOrder = [order.orderType, order.deliveryType].some((value) => {
        const type = (value ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
        return type === "PICK_UP" || type === "PICKUP";
    });
    const isCodOrder = String(order.paymentChannel ?? "").toUpperCase() === "COD";
    const isCompanySlip = String(order.paymentChannel ?? "").toUpperCase() === "COMPANY_SLIP";
    const canAdminRedispatchLalamove =
        isVerifiedShop &&
        !isPickupOrder &&
        ["PAYMENT_VERIFIED", "COOKING", "READY_FOR_PICKUP", "ON_THE_WAY"].includes(
            String(order.status).toUpperCase(),
        ) &&
        String(order.lalamoveStatus ?? "").toUpperCase() !== "COMPLETED";

    const handleCopyGrabExpressInfo = () => {
        const orderRef = order.lastOrderNo || `#${order.id}`;
        const shopGps =
            order.shopLatitude != null && order.shopLongitude != null
                ? `https://maps.google.com/?q=${order.shopLatitude},${order.shopLongitude}`
                : "N/A";
        const custGps =
            order.lat != null && order.lon != null
                ? `https://maps.google.com/?q=${order.lat},${order.lon}`
                : "N/A";
        const custAddress = [
            orderAddressText(order),
            order.buildingName ? `Building: ${order.buildingName}` : null,
            order.floor ? `Floor: ${order.floor}` : null,
            order.note ? `Note: ${order.note}` : null,
        ]
            .filter(Boolean)
            .join(" | ");

        const text = [
            `🆘 MYTOGETHER BACKUP DELIVERY (GrabExpress / Bolt)`,
            `Order: ${orderRef} (${order.status})`,
            order.handoverPin ? `Handover PIN: ${order.handoverPin}` : null,
            `Payment: ${order.paymentChannel || "SLIP"} · ฿${Number(order.totalAmount || 0).toFixed(2)}`,
            `--- PICKUP (SHOP) ---`,
            `Shop: ${order.shopName}${order.shopNameMm ? ` (${order.shopNameMm})` : ""}`,
            `Phone: ${order.shopPhone || "N/A"}`,
            `Address: ${order.shopAddress || "N/A"}`,
            `GPS: ${shopGps}`,
            `--- DROPOFF (CUSTOMER) ---`,
            `Customer: ${order.userFullName || order.customerName || "Customer"}`,
            `Phone: ${order.userPhone || "N/A"}`,
            `Address: ${custAddress || "N/A"}`,
            `GPS: ${custGps}`,
        ]
            .filter(Boolean)
            .join("\n");

        void navigator.clipboard.writeText(text);
        toast.success(`Copied backup GrabExpress info for ${orderRef}`);
    };
    const canManualConfirmCompanyPayment =
        isCompanySlip &&
        ["PENDING", "PAYMENT_SLIP_REQUESTED", "AWAITING_APPROVAL", "REVISED"].includes(
            String(order.status).toUpperCase(),
        );
    const allowedStatuses = ORDER_STATUSES.filter((s) => {
        if (s === order.status) return false;
        if (
            isCodOrder &&
            (s === "PAYMENT_SLIP_REQUESTED" ||
                s === "AWAITING_APPROVAL" ||
                s === "PAYMENT_VERIFIED")
        ) {
            return false;
        }
        return true;
    });

    // Suggest midpoint of distance-based estimate when entering delivery fee.
    // For Verified Shops, preserve the Lalamove server-quoted order.deliveryFee!
    // FREE promo: lock in 0 — do not suggest a Grab/Bolt mid range.
    useEffect(() => {
        if (status !== "PAYMENT_SLIP_REQUESTED") return;
        const current = getValues("deliveryFee");
        if (current !== "") return;

        if (isFreeDelivery) {
            setValue("deliveryFee", "0");
            return;
        }
        if (isVerifiedShop && order.deliveryFee > 0) {
            setValue("deliveryFee", String(order.deliveryFee));
            return;
        }
        if (order.estimatedDeliveryFeeMid == null) return;
        setValue("deliveryFee", String(order.estimatedDeliveryFeeMid));
    }, [
        status,
        isFreeDelivery,
        isVerifiedShop,
        order.deliveryFee,
        order.estimatedDeliveryFeeMid,
        getValues,
        setValue,
    ]);

    const onSubmit = (v: OrderStatusActionValues) => {
        const payload: UpdateOrderStatusPayload = { status: v.status as OrderStatus };

        if (v.status === "CANCELED") payload.cancelReason = v.cancelReason.trim();
        if (v.status === "ON_THE_WAY") payload.driverId = Number(v.driverId);
        if (v.status === "PAYMENT_SLIP_REQUESTED") {
            payload.orderDeliveryType = v.orderDeliveryType as "FAST" | "FLEXIBLE";
            payload.deliveryFee = isFreeDelivery ? 0 : Number(v.deliveryFee);
            payload.waitingTimeMinutes = Number(v.waitingTimeMinutes);
        }
        if (v.status === "REVISED") {
            payload.reviseReason = v.reviseReason.trim();
            payload.unavailableItems = v.unavailableItems;
        }

        // The mutation handles success/error toasts and invalidates the
        // order/history/board queries — see useUpdateOrderStatusMutation.
        updateStatus.mutate(payload, {
            onSuccess: () => reset(orderStatusActionDefaults),
        });
    };

    return (
        <Card className="border-primary/30">
            <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    SuperAdmin Action
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {canManualConfirmCompanyPayment && (
                    <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <span>MyTogether Dynamic QR Payment — Manual Confirm Override</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            Use this after checking K SHOP / K BIZ if the bridge phone was offline or EasySlip fell back to manual review. Moves order directly to <strong>COOKING</strong> with audit log.
                        </p>
                        <Input
                            value={manualNote}
                            onChange={(e) => setManualNote(e.target.value)}
                            placeholder="Optional note (e.g. Verified in K SHOP 149.73 THB)"
                            className="h-8 text-xs bg-background"
                        />
                        <Button
                            type="button"
                            size="sm"
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                            disabled={approveCompanyPayment.isPending}
                            onClick={() =>
                                approveCompanyPayment.mutate(manualNote.trim() || undefined, {
                                    onSuccess: () => setManualNote(""),
                                })
                            }
                        >
                            {approveCompanyPayment.isPending
                                ? "Confirming payment..."
                                : `Manual Confirm Paid (฿${Number(order.totalAmount || 0).toFixed(2)})`}
                        </Button>
                    </div>
                )}

                {!isPickupOrder && (
                    <div className="rounded-lg border border-orange-500/30 bg-orange-500/5 p-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-800 dark:text-orange-300">
                            <LifeBuoy className="h-3.5 w-3.5" />
                            <span>1-Click Admin Rescue Toolkit</span>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="w-full justify-start text-xs"
                                onClick={handleCopyGrabExpressInfo}
                            >
                                <Copy className="h-3.5 w-3.5 mr-2 shrink-0" />
                                Copy Backup GrabExpress Info
                            </Button>
                            {canAdminRedispatchLalamove && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="w-full justify-start text-xs border-orange-400 text-orange-700 hover:bg-orange-50 dark:text-orange-300"
                                    disabled={dispatchLalamove.isPending}
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                `Re-dispatch Lalamove rider for order ${order.lastOrderNo || `#${order.id}`} (bypassing shop penalty lock)?`,
                                            )
                                        ) {
                                            dispatchLalamove.mutate({ bypassPolicyLock: true });
                                        }
                                    }}
                                >
                                    <Bike className="h-3.5 w-3.5 mr-2 shrink-0" />
                                    {dispatchLalamove.isPending
                                        ? "Dispatching Lalamove..."
                                        : order.lalamoveDispatchLocked
                                          ? "Admin Re-Dispatch Lalamove (Bypass Lock)"
                                          : "Admin Re-Dispatch Lalamove"}
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                    <p className="text-xs text-muted-foreground">
                        Override the order status. Runs the same rules as the shop — driver
                        assignment, delivery details and item-revise are all handled below.
                    </p>
                    {isCodOrder && (
                        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            Cash on Delivery (COD) — Collect ฿{order.totalAmount} cash upon delivery
                        </div>
                    )}

                    {/* Status */}
                    <Controller
                        control={control}
                        name="status"
                        render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger className="h-9 text-sm">
                                    <SelectValue placeholder="Select new status…" />
                                </SelectTrigger>
                                <SelectContent>
                                    {allowedStatuses.map((s) => (
                                        <SelectItem key={s} value={s}>{s}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.status && <p className="text-xs text-destructive">{errors.status.message}</p>}

                    {/* CANCELED */}
                    {status === "CANCELED" && (
                        <div>
                            <Textarea placeholder="Cancel reason (required)" className="text-sm min-h-[64px]" {...register("cancelReason")} />
                            {errors.cancelReason && <p className="text-xs text-destructive mt-1">{errors.cancelReason.message}</p>}
                        </div>
                    )}

                    {/* ON_THE_WAY → driver */}
                    {status === "ON_THE_WAY" && (
                        <Controller
                            control={control}
                            name="driverId"
                            render={({ field }) => (
                                <DriverPicker
                                    shopId={order.shopId}
                                    value={field.value}
                                    onChange={field.onChange}
                                    error={errors.driverId?.message}
                                />
                            )}
                        />
                    )}

                    {/* PAYMENT_SLIP_REQUESTED → delivery details */}
                    {status === "PAYMENT_SLIP_REQUESTED" && (
                        <div className="space-y-2 rounded-md border bg-muted/30 p-2">
                            <p className="text-[11px] font-medium text-muted-foreground">Delivery details</p>
                            <Controller
                                control={control}
                                name="orderDeliveryType"
                                render={({ field }) => (
                                    <Select value={field.value} onValueChange={field.onChange}>
                                        <SelectTrigger className="h-9 text-sm">
                                            <SelectValue placeholder="Delivery type…" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="FAST">FAST</SelectItem>
                                            <SelectItem value="FLEXIBLE">FLEXIBLE</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {errors.orderDeliveryType && <p className="text-xs text-destructive">{errors.orderDeliveryType.message}</p>}
                            <Input
                                type="number"
                                placeholder={
                                    isFreeDelivery
                                        ? "0"
                                        : order.estimatedDeliveryFeeMid != null
                                          ? String(order.estimatedDeliveryFeeMid)
                                          : "Delivery fee"
                                }
                                className="h-8 text-sm"
                                readOnly={isFreeDelivery}
                                disabled={isFreeDelivery}
                                {...register("deliveryFee")}
                            />
                            {isFreeDelivery ? (
                                <p className="text-[11px] font-medium text-emerald-600 leading-snug">
                                    FREE delivery — no fee charged
                                </p>
                            ) : (
                                order.estimatedDeliveryFeeLabel && (
                                    <p className="text-[11px] text-muted-foreground leading-snug">
                                        Est. {order.estimatedDeliveryFeeLabel}
                                        {order.estimatedDeliveryDistanceKm != null
                                            ? ` (${order.estimatedDeliveryDistanceKm} km)`
                                            : ""}{" "}
                                        — based on distance; adjust to actual Grab/Bolt
                                    </p>
                                )
                            )}
                            {errors.deliveryFee && <p className="text-xs text-destructive">{errors.deliveryFee.message}</p>}
                            <Input type="number" placeholder="Waiting time (minutes)" className="h-8 text-sm" {...register("waitingTimeMinutes")} />
                            {errors.waitingTimeMinutes && <p className="text-xs text-destructive">{errors.waitingTimeMinutes.message}</p>}
                        </div>
                    )}

                    {/* REVISED → unavailable items + reason */}
                    {status === "REVISED" && (
                        <div className="space-y-2 rounded-md border bg-muted/30 p-2">
                            <p className="text-[11px] font-medium text-muted-foreground">Mark unavailable items</p>
                            <Controller
                                control={control}
                                name="unavailableItems"
                                render={({ field }) => (
                                    <>
                                        {order.items && order.items.length > 0 ? (
                                            <div className="space-y-1 max-h-[200px] overflow-y-auto">
                                                {order.items.map((item) => {
                                                    const itemId = Number(item.id);
                                                    const checked = field.value.includes(itemId);
                                                    return (
                                                        <label key={itemId} className="flex items-center gap-2 text-sm cursor-pointer rounded px-1 py-1 hover:bg-muted">
                                                            <input
                                                                type="checkbox"
                                                                className="h-4 w-4 accent-primary"
                                                                checked={checked}
                                                                onChange={() =>
                                                                    field.onChange(
                                                                        checked
                                                                            ? field.value.filter((i) => i !== itemId)
                                                                            : [...field.value, itemId],
                                                                    )
                                                                }
                                                            />
                                                            <span className="flex-1 truncate">
                                                                {item.quantity}× {item.menuItemName || item.name || `Item #${itemId}`}
                                                            </span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <p className="text-xs italic text-muted-foreground">No items on this order.</p>
                                        )}
                                    </>
                                )}
                            />
                            {errors.unavailableItems && <p className="text-xs text-destructive">{errors.unavailableItems.message}</p>}
                            <Textarea placeholder="Revise reason (required)" className="text-sm min-h-[56px]" {...register("reviseReason")} />
                            {errors.reviseReason && <p className="text-xs text-destructive">{errors.reviseReason.message}</p>}
                        </div>
                    )}

                    <Button type="submit" className="w-full" size="sm" disabled={!status || updateStatus.isPending}>
                        {updateStatus.isPending ? "Applying…" : "Apply Status Change"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
