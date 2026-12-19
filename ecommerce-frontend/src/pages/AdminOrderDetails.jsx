
import {
  Container,
  Paper,
  Typography,
  Box,
  CircularProgress,
  Divider,
  Button,
  Chip,
  Stack,
  Grid,
} from "@mui/material";

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  adminOrderService,
  adminPaymentService,
} from "../api/services";

import { isAdmin } from "../utils/authUtils";

// ============= STATUS LABELS =============
const STATUS_LABELS = {
  CREATED: "Created",
  PAYMENT_PENDING: "Payment Pending",
  PAID: "Paid",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUND_INITIATED: "Refund Initiated",
  REFUNDED: "Refunded",
};

const STATUS_COLORS = {
  CREATED: { text: "#616161" },
  PAYMENT_PENDING: { text: "#e65100" },
  PAID: { text: "#1565c0" },
  SHIPPED: { text: "#006064" },
  DELIVERED: { text: "#1b5e20" },
  CANCELLED: { text: "#b71c1c" },
  REFUND_INITIATED: { text: "#e65100" },
  REFUNDED: { text: "#1b5e20" },
};

// ============= HELPERS =============
const formatCurrency = (value) => {
  if (value === null || value === undefined) return "—";

  return `${Number(value).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("tr-TR");
};

// ============= STATUS CHIP =============
const StatusChip = ({ status }) => {
  const palette = STATUS_COLORS[status] || STATUS_COLORS.CREATED;
  const label = STATUS_LABELS[status] || status || "—";

  return (
    <Chip
      label={label}
      variant="outlined"
      sx={{
        height: 30,
        borderRadius: 999,
        fontWeight: 900,
        fontSize: "0.78rem",
        color: palette.text,
        borderColor: "rgba(0,0,0,0.15)",
        bgcolor: "rgba(0,0,0,0.02)",
      }}
    />
  );
};

// ============= INFO CARD =============
const InfoCard = ({ label, value }) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: 3,
        border: "1px solid rgba(0,0,0,0.07)",
        bgcolor: "rgba(0,0,0,0.015)",
      }}
    >
      <Typography
        sx={{
          fontSize: "0.78rem",
          fontWeight: 900,
          color: "text.secondary",
          letterSpacing: 0.3,
        }}
      >
        {label}
      </Typography>

      <Typography
        sx={{
          mt: 0.6,
          fontWeight: 900,
          fontSize: "1.05rem",
          color: "#111827",
        }}
      >
        {value}
      </Typography>
    </Paper>
  );
};

// ============= SECTION TITLE =============
const SectionTitle = ({ title }) => {
  return (
    <Typography
      sx={{
        fontWeight: 900,
        fontSize: "0.95rem",
        color: "#111827",
        letterSpacing: 0.2,
        mb: 1.3,
      }}
    >
      {title}
    </Typography>
  );
};

// ============= ADMIN ORDER DETAILS =============
const AdminOrderDetails = () => {
  const navigate = useNavigate();
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // İade sürecinin arayüz durumları
  const [returnReceived, setReturnReceived] = useState(false);
  const [returnInspected, setReturnInspected] = useState(false);

  useEffect(() => {
    if (!isAdmin()) {
      alert("You are not authorized to access this page");
      navigate("/");
      return;
    }

    fetchOrder();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  // ============= FETCH ORDER =============
  const fetchOrder = async () => {
    try {
      setLoading(true);

      const res = await adminOrderService.getAdminOrderById(orderId);

      setOrder(res.data);

      // Backend DTO bu alanları döndürüyorsa mevcut durumları yükle.
      setReturnReceived(Boolean(res.data.returnReceived));
      setReturnInspected(Boolean(res.data.returnInspected));
    } catch (error) {
      console.error("FETCH ORDER ERROR:", error.response?.data || error);

      alert(
        error.response?.data?.message ||
        "Failed to load order details"
      );

      navigate("/admin/orders");
    } finally {
      setLoading(false);
    }
  };

  // ============= ALLOWED STATUS TRANSITIONS =============
  const getAllowedNextStatuses = (currentStatus) => {
    if (currentStatus === "CREATED") {
      return ["CANCELLED"];
    }

    if (currentStatus === "PAYMENT_PENDING") {
      return ["CANCELLED"];
    }

    if (currentStatus === "PAID") {
      return ["SHIPPED", "CANCELLED"];
    }

    if (currentStatus === "SHIPPED") {
      return ["DELIVERED"];
    }

    return [];
  };

  // ============= UPDATE ORDER STATUS =============
  const handleUpdateStatus = async (newStatus) => {
    try {
      setUpdating(true);

      await adminOrderService.updateOrderStatus(
        order.orderId,
        newStatus
      );

      await fetchOrder();
    } catch (error) {
      console.error(
        "ORDER STATUS ERROR:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Failed to update status"
      );
    } finally {
      setUpdating(false);
    }
  };

  // ============= APPROVE REFUND =============
  const handleApproveRefund = async () => {
    try {
      setUpdating(true);

      await adminPaymentService.approveRefund(order.orderId);

      setReturnReceived(false);
      setReturnInspected(false);

      await fetchOrder();

      alert("Refund request approved. Waiting for returned product.");
    } catch (error) {
      console.error(
        "APPROVE REFUND ERROR:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Failed to approve refund"
      );
    } finally {
      setUpdating(false);
    }
  };

  // ============= REJECT REFUND =============
  const handleRejectRefund = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to reject this refund request?"
    );

    if (!confirmed) return;

    try {
      setUpdating(true);

      await adminPaymentService.rejectRefund(order.orderId);

      setReturnReceived(false);
      setReturnInspected(false);

      await fetchOrder();

      alert("Refund request rejected.");
    } catch (error) {
      console.error(
        "REJECT REFUND ERROR:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Failed to reject refund"
      );
    } finally {
      setUpdating(false);
    }
  };

  // ============= MARK RETURN RECEIVED =============
  const handleReturnReceived = async () => {
    try {
      setUpdating(true);

      await adminOrderService.markReturnReceived(order.orderId);

      setReturnReceived(true);

      alert("Return received successfully.");

      await fetchOrder();
    } catch (error) {
      console.error(
        "RETURN RECEIVED ERROR:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Return receiving failed."
      );
    } finally {
      setUpdating(false);
    }
  };

  // ============= INSPECT RETURNED PRODUCT =============
  const handleReturnInspection = async () => {
    try {
      setUpdating(true);

      // Şimdilik ürünün tekrar satılabilir olduğunu kabul ediyoruz.
      await adminOrderService.inspectReturnedProduct(
        order.orderId,
        true
      );

      setReturnInspected(true);

      alert("Product inspection completed.");

      await fetchOrder();
    } catch (error) {
      console.error(
        "PRODUCT INSPECTION ERROR:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Product inspection failed."
      );
    } finally {
      setUpdating(false);
    }
  };

  // ============= COMPLETE REFUND =============
  const handleCompleteRefund = async () => {
    try {
      setUpdating(true);

      await adminPaymentService.completeRefund(order.orderId);

      await fetchOrder();

      alert("Refund completed successfully.");
    } catch (error) {
      console.error(
        "COMPLETE REFUND ERROR:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Failed to complete refund"
      );
    } finally {
      setUpdating(false);
    }
  };

  // ============= COMPLETE CANCELLATION REFUND =============
  const handleCompleteCancellationRefund = async () => {
    const confirmed = window.confirm(
      "Complete cancellation refund? Product stock will be restored."
    );

    if (!confirmed) return;

    try {
      setUpdating(true);

      await adminPaymentService.completeCancellationRefund(order.orderId);

      await fetchOrder();

      alert("Cancellation refund completed successfully.");
    } catch (error) {
      console.error(
        "COMPLETE CANCELLATION REFUND ERROR:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Failed to complete cancellation refund"
      );
    } finally {
      setUpdating(false);
    }
  };

  // ============= LOADING =============
  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "calc(100vh - 64px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "rgba(0,0,0,0.01)",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!order) return null;

  const allowedStatuses = getAllowedNextStatuses(order.status);

  // ============= PAGE =============
  return (
    <Box
      sx={{
        bgcolor: "rgba(0,0,0,0.015)",
        minHeight: "calc(100vh - 64px)",
      }}
    >
      <Container maxWidth="lg" sx={{ py: { xs: 2.5, md: 4 } }}>
        {/* ORDER HEADER */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.2, md: 3 },
            borderRadius: 4,
            border: "1px solid rgba(0,0,0,0.08)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
            mb: 3,
            bgcolor: "rgba(255,255,255,0.9)",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            gap={2}
          >
            <Box>
              <Typography
                variant="h5"
                sx={{ fontWeight: 900, color: "#111827" }}
              >
                Order Details
              </Typography>

              <Typography
                sx={{ color: "text.secondary", fontWeight: 700 }}
              >
                Order #{order.orderId}
              </Typography>
            </Box>

            <Stack direction="row" alignItems="center" gap={1}>
              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: "0.95rem",
                  color: "text.secondary",
                }}
              >
                Status:
              </Typography>

              <StatusChip status={order.status} />
            </Stack>
          </Stack>
        </Paper>

        {/* ORDER CONTENT */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.2, md: 3 },
            borderRadius: 4,
            border: "1px solid rgba(0,0,0,0.08)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
            bgcolor: "rgba(255,255,255,0.92)",
          }}
        >
          <SectionTitle title="Order Info" />

          <Grid container spacing={2}>
            <Grid item xs={12} md={3}>
              <InfoCard
                label="ORDER ID"
                value={`#${order.orderId}`}
              />
            </Grid>

            <Grid item xs={12} md={3}>
              <InfoCard
                label="PRODUCT SUBTOTAL"
                value={formatCurrency(order.subtotalAmount)}
              />
            </Grid>

            <Grid item xs={12} md={3}>
              <InfoCard
                label="SHIPPING FEE"
                value={
                  Number(order.shippingFee) === 0
                    ? "Free"
                    : formatCurrency(order.shippingFee)
                }
              />
            </Grid>

            <Grid item xs={12} md={3}>
              <InfoCard
                label="TOTAL AMOUNT"
                value={formatCurrency(order.totalAmount)}
              />
            </Grid>

            <Grid item xs={12} md={3}>
              <InfoCard
                label="REFUNDED AMOUNT"
                value={formatCurrency(order.refundedAmount)}
              />
            </Grid>

            <Grid item xs={12} md={3}>
              <InfoCard
                label="CREATED AT"
                value={formatDateTime(order.createdAt)}
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* CUSTOMER */}
          <SectionTitle title="Customer (Account)" />

          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              border: "1px solid rgba(0,0,0,0.07)",
              bgcolor: "rgba(0,0,0,0.015)",
            }}
          >
            <Typography
              sx={{
                fontWeight: 900,
                fontSize: "1rem",
                color: "#111827",
              }}
            >
              {order.userBasicDTO?.username || "—"}
            </Typography>

            <Typography
              sx={{
                fontWeight: 700,
                fontSize: "0.88rem",
                color: "text.secondary",
                mt: 0.4,
              }}
            >
              User ID: {order.userId ?? "—"}
            </Typography>
          </Paper>

          <Divider sx={{ my: 3 }} />

          {/* DELIVERY DETAILS */}
          <SectionTitle title="Delivery Details" />

          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              border: "1px solid rgba(0,0,0,0.07)",
              bgcolor: "rgba(0,0,0,0.015)",
            }}
          >
            {order.shippingAddressDTO ? (
              <Box>
                <Typography sx={{ fontWeight: 900, color: "#111827" }}>
                  {order.shippingAddressDTO.fullName || "—"}
                </Typography>

                <Typography
                  sx={{
                    fontWeight: 700,
                    color: "text.secondary",
                    mt: 0.5,
                  }}
                >
                  Phone: {order.shippingAddressDTO.phoneNumber || "—"}
                </Typography>

                <Typography
                  sx={{
                    fontWeight: 800,
                    mt: 0.8,
                    color: "#111827",
                  }}
                >
                  {order.shippingAddressDTO.streetAddress},{" "}
                  {order.shippingAddressDTO.city},{" "}
                  {order.shippingAddressDTO.state},{" "}
                  {order.shippingAddressDTO.country} -{" "}
                  {order.shippingAddressDTO.postalCode}
                </Typography>

                {order.shippingAddressDTO.deliveryInstructions && (
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color: "text.secondary",
                      mt: 0.8,
                    }}
                  >
                    Instructions:{" "}
                    {order.shippingAddressDTO.deliveryInstructions}
                  </Typography>
                )}
              </Box>
            ) : (
              <Typography sx={{ fontWeight: 700, color: "text.secondary" }}>
                —
              </Typography>
            )}
          </Paper>

          <Divider sx={{ my: 3 }} />

          {/* ORDER ITEMS */}
          <SectionTitle title="Items in this Order" />

          {order.items?.length ? (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1.2,
              }}
            >
              {order.items.map((item) => (
                <Paper
                  key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
                  elevation={0}
                  sx={{
                    p: 1.6,
                    borderRadius: 3,
                    border: "1px solid rgba(0,0,0,0.08)",
                    bgcolor: "rgba(0,0,0,0.015)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.6,
                      minWidth: 0,
                    }}
                  >
                    <img
                      src={item.imageUrl || "/placeholder.png"}
                      alt={item.productName}
                      style={{
                        width: 62,
                        height: 62,
                        objectFit: "contain",
                        borderRadius: 14,
                        background: "#fff",
                        border: "1px solid rgba(0,0,0,0.10)",
                        flexShrink: 0,
                      }}
                      onError={(event) => {
                        event.target.src = "/placeholder.png";
                      }}
                    />

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{ fontWeight: 900, color: "#111827" }}
                        noWrap
                      >
                        {item.productName}
                      </Typography>

                      <Typography
                        sx={{
                          fontWeight: 700,
                          color: "text.secondary",
                          fontSize: "0.85rem",
                        }}
                        noWrap
                      >
                        Product ID: {item.productId}
                      </Typography>

                      <Typography
                        sx={{
                          fontWeight: 700,
                          color: "text.secondary",
                          fontSize: "0.85rem",
                        }}
                      >
                        Color: {item.selectedColor || "—"} · Size:{" "}
                        {item.selectedSize || "—"}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ textAlign: "right" }}>
                    <Typography sx={{ fontWeight: 900, color: "#111827" }}>
                      Qty: {item.quantity}
                    </Typography>

                    <Typography
                      sx={{
                        fontWeight: 800,
                        color: "text.secondary",
                        fontSize: "0.85rem",
                        mt: 0.2,
                      }}
                    >
                      {formatCurrency(
                        Number(item.priceAtPurchase || 0) *
                        Number(item.quantity || 0)
                      )}
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </Box>
          ) : (
            <Typography sx={{ fontWeight: 700, color: "text.secondary" }}>
              No items found
            </Typography>
          )}

          <Divider sx={{ my: 3 }} />

          {/* NORMAL ORDER STATUS */}
          <SectionTitle title="Update Order Status" />

          <Stack direction="row" gap={1} flexWrap="wrap">
            {["SHIPPED", "DELIVERED", "CANCELLED"].map((status) => {
              const allowed = allowedStatuses.includes(status);
              const isActive = order.status === status;

              return (
                <Button
                  key={status}
                  variant={isActive ? "contained" : "outlined"}
                  disabled={!allowed || updating}
                  onClick={() => handleUpdateStatus(status)}
                  sx={{
                    borderRadius: 999,
                    fontWeight: 900,
                    textTransform: "none",
                    px: 2,
                    bgcolor: isActive ? "#111827" : "transparent",
                    color: isActive ? "#fff" : "#111827",
                    borderColor: "rgba(0,0,0,0.18)",
                    "&:hover": {
                      bgcolor: isActive
                        ? "#111827"
                        : "rgba(0,0,0,0.04)",
                    },
                  }}
                >
                  {STATUS_LABELS[status]}
                </Button>
              );
            })}
          </Stack>

          {/* REFUND REQUEST ACTIONS */}
          {order.status === "DELIVERED" && order.refundRequested && (
            <Box sx={{ mt: 3 }}>
              <SectionTitle title="Refund Request" />

              <Stack direction="row" gap={1} flexWrap="wrap">
                <Button
                  variant="contained"
                  color="success"
                  disabled={updating}
                  onClick={handleApproveRefund}
                  sx={{ borderRadius: 999, fontWeight: 900 }}
                >
                  Approve Refund
                </Button>

                <Button
                  variant="outlined"
                  color="error"
                  disabled={updating}
                  onClick={handleRejectRefund}
                  sx={{ borderRadius: 999, fontWeight: 900 }}
                >
                  Reject Refund
                </Button>
              </Stack>
            </Box>
          )}

          {/* REFUND PROCESS */}
          {order.status === "REFUND_INITIATED" && (
            <Box sx={{ mt: 3 }}>
              {order.refundRequested ? (
                <>
                  <SectionTitle title="Return and Refund Process" />

                  <Stack direction="row" gap={1} flexWrap="wrap">
                    <Button
                      variant="outlined"
                      disabled={updating || returnReceived}
                      onClick={handleReturnReceived}
                      sx={{ borderRadius: 999, fontWeight: 900 }}
                    >
                      Return Received
                    </Button>

                    <Button
                      variant="outlined"
                      disabled={updating || !returnReceived || returnInspected}
                      onClick={handleReturnInspection}
                      sx={{ borderRadius: 999, fontWeight: 900 }}
                    >
                      Inspect Product (Restockable)
                    </Button>

                    <Button
                      variant="contained"
                      color="success"
                      disabled={updating || !returnInspected}
                      onClick={handleCompleteRefund}
                      sx={{ borderRadius: 999, fontWeight: 900 }}
                    >
                      Complete Refund
                    </Button>
                  </Stack>

                  <Typography
                    sx={{
                      mt: 1.5,
                      color: "text.secondary",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                    }}
                  >
                    Complete the return receipt and product inspection before
                    completing the refund.
                  </Typography>
                </>
              ) : (
                <>
                  <SectionTitle title="Cancellation Refund" />

                  <Typography
                    sx={{
                      mb: 1.5,
                      color: "text.secondary",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                    }}
                  >
                    This order was cancelled before shipment. No product return
                    or inspection is required.
                  </Typography>

                  <Button
                    variant="contained"
                    color="success"
                    disabled={updating}
                    onClick={handleCompleteCancellationRefund}
                    sx={{ borderRadius: 999, fontWeight: 900 }}
                  >
                    Complete Cancellation Refund
                  </Button>
                </>
              )}
            </Box>
          )}

          {/* LOADING INDICATOR */}
          {updating && (
            <Stack
              direction="row"
              alignItems="center"
              gap={1}
              sx={{ mt: 2 }}
            >
              <CircularProgress size={18} />

              <Typography
                sx={{ fontWeight: 800, color: "text.secondary" }}
              >
                Updating status...
              </Typography>
            </Stack>
          )}
        </Paper>
      </Container>
    </Box>
  );
};

export default AdminOrderDetails;
