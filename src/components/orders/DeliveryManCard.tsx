import { useState } from "react";
import { Link } from "react-router-dom";
import { Order } from "@/services/orderService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Bike, ExternalLink, Lock, Phone, RefreshCw, UserRound } from "lucide-react";
import { TableImage } from "@/components/TableImage";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useDispatchLalamoveMutation } from "@/hooks/orders/useOrders";
import { deliveryTrackingTarget, type DeliveryCourier } from "./order-format";

const TERMINAL_FAILED_LALAMOVE = new Set([
    "CANCELED",
    "CANCELLED",
    "DRIVER_CANCELLED",
    "EXPIRED",
    "REJECTED",
]);

const DISPATCHABLE_ORDER_STATUSES = new Set([
    "COOKING",
    "READY_FOR_PICKUP",
    "ON_THE_WAY",
]);

const COURIER_LABELS: Record<DeliveryCourier, string> = {
    bolt: "Bolt",
    grab: "Grab",
    lalamove: "Lalamove",
};

const COURIER_BADGE: Record<DeliveryCourier, string> = {
    bolt: "bg-[#32BB78]/15 text-[#0F6E42] dark:text-[#8EE0B5]",
    grab: "bg-[#00B14F]/15 text-[#067A38] dark:text-[#7DDBA4]",
    lalamove: "bg-[#FF6A00]/15 text-[#C2410C] dark:text-[#FDBA74]",
};

function isPickupOrder(order: Order): boolean {
    return [order.orderType, order.deliveryType].some((value) => {
        const type = (value ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
        return type === "PICK_UP" || type === "PICKUP";
    });
}

/**
 * Who is carrying this order: a Bolt or Grab tracking link the shop pasted,
 * or the shop's own delivery driver.
 */
export function DeliveryManCard({
    order,
    canAdminDispatch = false,
}: {
    order: Order;
    canAdminDispatch?: boolean;
}) {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const dispatchLalamove = useDispatchLalamoveMutation(String(order.id));

    if (isPickupOrder(order)) return null;

    const tracking = deliveryTrackingTarget(order.trackingUrl);
    const driver = order.driver;
    const name = driver?.name?.trim() || "";
    const phone = driver?.phone?.trim() || "";
    const vehicle = driver?.vehicleNo?.trim() || "";
    const photo = driver?.profileUrl?.trim() || "";
    const hasPerson = Boolean(name || phone || vehicle || photo);
    const hasLalamove = Boolean(order.lalamoveOrderId || order.lalamoveStatus || tracking?.courier === "lalamove");

    const isVerifiedShop = Boolean(order.isVerified || order.isVerifiedShop);
    const normalizedLalamoveStatus = String(order.lalamoveStatus ?? "").trim().toUpperCase();
    const isLalamoveFailed = TERMINAL_FAILED_LALAMOVE.has(normalizedLalamoveStatus);
    const isLalamoveCompleted = normalizedLalamoveStatus === "COMPLETED";
    const canDispatchLalamoveOrder = Boolean(
        canAdminDispatch &&
        isVerifiedShop &&
        DISPATCHABLE_ORDER_STATUSES.has(String(order.status)) &&
        !isLalamoveCompleted,
    );

    if (!tracking && !hasPerson && !hasLalamove && !canDispatchLalamoveOrder) return null;

    const tel = phone.replace(/[^\d+]/g, "");
    const courierKey: DeliveryCourier | null =
        tracking?.courier ?? (hasLalamove || canDispatchLalamoveOrder ? "lalamove" : null);
    const isActiveLalamove = Boolean(
        order.lalamoveOrderId &&
        !isLalamoveFailed &&
        !isLalamoveCompleted,
    );
    const buttonLabel = order.lalamoveOrderId || isLalamoveFailed
        ? "Re-dispatch Lalamove Rider"
        : "Call Lalamove Rider";

    const confirmDescriptionParts = [
        isActiveLalamove
            ? `This will cancel the current active Lalamove request (${order.lalamoveOrderId}) and request a new rider for order #${order.lastOrderNo || order.id}.`
            : `Request a new Lalamove rider for order #${order.lastOrderNo || order.id}.`,
    ];
    if (order.lalamoveDispatchLocked) {
        confirmDescriptionParts.push(
            `Note: This shop currently has a Lalamove Penalty Lock (${order.unpaidPenaltyStrikes ?? 0}/${order.maxUnpaidPenaltyStrikes ?? 3} unpaid strikes, ฿${order.unpaidPenaltyTotalThb ?? 0}). Confirming will perform a SuperAdmin override for this order.`,
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                        <Bike className="h-4 w-4" />
                        Delivery man
                    </span>
                    {courierKey && (
                        <span
                            className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-1 text-sm font-semibold ${COURIER_BADGE[courierKey]}`}
                        >
                            {COURIER_LABELS[courierKey]}
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                {order.lalamoveStatus && (
                    <div className="flex justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">Lalamove Status</span>
                        <span className="font-semibold text-right">{order.lalamoveStatus}</span>
                    </div>
                )}

                {order.lalamoveOrderId && (
                    <div className="flex justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">Lalamove Order ID</span>
                        <span className="font-mono text-xs font-medium text-right">{order.lalamoveOrderId}</span>
                    </div>
                )}

                {hasPerson && (
                    <div className="flex items-center gap-3">
                        <TableImage
                            src={photo || null}
                            alt={name || "Delivery man"}
                            size="lg"
                            fallbackIcon={<UserRound className="h-5 w-5 text-muted-foreground" />}
                        />
                        {name && (
                            <p className="min-w-0 font-medium truncate" title={name}>
                                {name}
                            </p>
                        )}
                    </div>
                )}

                {phone && (
                    <div className="flex justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">Phone</span>
                        {tel.length >= 6 ? (
                            <a href={`tel:${tel}`} className="font-medium inline-flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {phone}
                            </a>
                        ) : (
                            <span className="font-medium inline-flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {phone}
                            </span>
                        )}
                    </div>
                )}

                {vehicle && (
                    <div className="flex justify-between gap-3 text-sm">
                        <span className="shrink-0 text-muted-foreground">Vehicle</span>
                        <span className="font-medium text-right break-words">{vehicle}</span>
                    </div>
                )}

                {tracking && (
                    <a
                        href={tracking.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open {COURIER_LABELS[tracking.courier]} tracking
                    </a>
                )}

                {canDispatchLalamoveOrder && (
                    <div className="pt-2 border-t space-y-2.5">
                        {isLalamoveFailed && (
                            <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                                <span>
                                    Lalamove status is <strong>{normalizedLalamoveStatus}</strong>. Call a new Lalamove rider below to keep this delivery moving.
                                </span>
                            </div>
                        )}

                        {order.lalamoveDispatchLocked && (
                            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive space-y-1">
                                <div className="flex items-start gap-2 font-medium">
                                    <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                    <span>
                                        Shop Lalamove Penalty Locked ({order.unpaidPenaltyStrikes ?? 0}/{order.maxUnpaidPenaltyStrikes ?? 3} unpaid strikes · ฿{order.unpaidPenaltyTotalThb ?? 0})
                                    </span>
                                </div>
                                <p className="text-[11px] opacity-90">
                                    Shop App dispatch is blocked. SuperAdmin can still override below or{" "}
                                    <Link to="/orders/delivery-range" className="underline font-medium">
                                        resolve penalties
                                    </Link>
                                    .
                                </p>
                            </div>
                        )}

                        <Button
                            type="button"
                            size="sm"
                            variant={isLalamoveFailed ? "default" : "outline"}
                            className="w-full"
                            disabled={dispatchLalamove.isPending}
                            onClick={() => setConfirmOpen(true)}
                        >
                            <RefreshCw className={`h-3.5 w-3.5 mr-2 ${dispatchLalamove.isPending ? "animate-spin" : ""}`} />
                            {dispatchLalamove.isPending ? "Requesting Lalamove…" : buttonLabel}
                        </Button>

                        <ConfirmDialog
                            open={confirmOpen}
                            onOpenChange={setConfirmOpen}
                            title={order.lalamoveDispatchLocked ? "Override Lock & Call Lalamove Rider?" : `${buttonLabel}?`}
                            description={confirmDescriptionParts.join(" ")}
                            confirmText={order.lalamoveDispatchLocked ? "Override & Call Rider" : "Call Lalamove Rider"}
                            loading={dispatchLalamove.isPending}
                            onConfirm={async () => {
                                await dispatchLalamove
                                    .mutateAsync({ bypassPolicyLock: true })
                                    .catch(() => undefined);
                            }}
                        />
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
