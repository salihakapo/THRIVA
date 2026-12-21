import {
  Container,
  Typography,
  Card,
  CardContent,
  Chip,
  Box,
  Button,
  Divider,
  CircularProgress,
  Paper,
  Stack,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  InputAdornment,
  IconButton,
  FormControl,
  Select,
  MenuItem,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { orderService } from "../api/services";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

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

const formatCurrency = (value) => {
  if (value === null || value === undefined) return "—";

  return `${Number(value).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString();
};

const formatDateLong = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Orders = () => {
  const navigate = useNavigate();

  const [cancelLoading, setCancelLoading] = useState({});

  // Partial return request state
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [returnOrder, setReturnOrder] = useState(null);
  const [returnItems, setReturnItems] = useState([]);
  const [returnLoading, setReturnLoading] = useState(false);
  const [returnSubmitting, setReturnSubmitting] = useState(false);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(null);

  const [searchId, setSearchId] = useState("");

  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showToast = (message, severity = "success") => {
    setToast({ open: true, message, severity });
  };

  const closeToast = () => {
    setToast((prev) => ({ ...prev, open: false }));
  };

  const [confirmBox, setConfirmBox] = useState({
    open: false,
    title: "",
    message: "",
    action: null,
  });

  const openConfirm = ({ title, message, action }) => {
    setConfirmBox({ open: true, title, message, action });
  };

  const closeConfirm = () => {
    setConfirmBox({ open: false, title: "", message: "", action: null });
  };

  const handleConfirmYes = async () => {
    try {
      if (confirmBox.action) await confirmBox.action();
    } finally {
      closeConfirm();
    }
  };

  const fetchOrders = async () => {
    try {
      const params = {};
      if (filter) params.status = filter;

      const res = await orderService.getMyOrders(params);
      const orderData = res.data?.content || res.data || [];
      setOrders(Array.isArray(orderData) ? orderData : []);
    } catch (err) {
      setOrders([]);
      showToast("Failed to fetch orders", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const getChipColor = (status) => {
    switch (status) {
      case "PAYMENT_PENDING":
        return "warning";
      case "CREATED":
        return "default";
      case "PAID":
        return "info";
      case "SHIPPED":
        return "primary";
      case "DELIVERED":
        return "success";
      case "CANCELLED":
        return "error";
      case "REFUND_INITIATED":
        return "secondary";
      case "REFUNDED":
        return "success";
      default:
        return "default";
    }
  };

  const handleCancelOrder = async (orderId) => {
    openConfirm({
      title: "Cancel Order",
      message: "Are you sure you want to cancel this order?",
      action: async () => {
        try {
          setCancelLoading((prev) => ({ ...prev, [orderId]: true }));
          await orderService.cancelOrder(orderId);
          showToast("Order cancelled successfully", "success");
          await fetchOrders();
        } catch (err) {
          showToast(err.response?.data?.message || err.message, "error");
        } finally {
          setCancelLoading((prev) => ({ ...prev, [orderId]: false }));
        }
      },
    });
  };

  // Kullanıcı: Siparişin ürünlerini ve önceki iade taleplerini getirir.
  const handleOpenReturnDialog = async (orderId) => {
    try {
      setReturnLoading(true);
      setReturnOrder(null);
      setReturnItems([]);
      setReturnDialogOpen(true);

      const [orderRes, returnRes] = await Promise.all([
        orderService.getOrderById(orderId),
        orderService.getReturnRequestsByOrder(orderId),
      ]);

      const detail = orderRes.data;
      const returnRequests = returnRes.data || [];

      // Reddedilmiş talepler kalan iade miktarından düşülmez.
      const requestedQuantities = {};

      returnRequests
        .filter((request) => request.status !== "REJECTED")
        .forEach((request) => {
          (request.items || []).forEach((item) => {
            const itemId = item.orderItemId;

            requestedQuantities[itemId] =
              (requestedQuantities[itemId] || 0) +
              Number(item.requestedQuantity || 0);
          });
        });

      setReturnOrder(detail);

      setReturnItems(
        (detail.items || []).map((item) => {
          const alreadyRequested =
            requestedQuantities[item.orderItemId] || 0;

          const remainingQuantity = Math.max(
            0,
            item.quantity - alreadyRequested
          );

          return {
            ...item,
            alreadyRequested,
            remainingQuantity,
            returnQuantity: 0,
          };
        })
      );
    } catch (err) {
      setReturnDialogOpen(false);

      showToast(
        err.response?.data?.message ||
        "Could not load order products or return history",
        "error"
      );
    } finally {
      setReturnLoading(false);
    }
  };

  const handleReturnQuantityChange = (orderItemId, value) => {
    const quantity = Math.max(0, Number(value) || 0);

    setReturnItems((prev) =>
      prev.map((item) =>
        item.orderItemId === orderItemId
          ? {
            ...item,
            returnQuantity: Math.min(
              quantity,
              item.remainingQuantity
            ),
          }
          : item
      )
    );
  };

  const handleSubmitReturnRequest = async () => {
    const selectedItems = returnItems
      .filter((item) => item.returnQuantity > 0)
      .map((item) => ({
        orderItemId: item.orderItemId,
        quantity: item.returnQuantity,
      }));

    if (selectedItems.length === 0) {
      showToast("Please select at least one product to return.", "warning");
      return;
    }

    try {
      setReturnSubmitting(true);
      await orderService.createReturnRequest(returnOrder.orderId, selectedItems);

      showToast("Return request submitted successfully.", "success");
      setReturnDialogOpen(false);
      setReturnOrder(null);
      setReturnItems([]);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Could not submit return request",
        "error"
      );
    } finally {
      setReturnSubmitting(false);
    }
  };

  const closeReturnDialog = () => {
    if (returnSubmitting) return;
    setReturnDialogOpen(false);
    setReturnOrder(null);
    setReturnItems([]);
  };

  const estimatedRefund = returnItems.reduce(
    (total, item) =>
      total + Number(item.priceAtPurchase || 0) * Number(item.returnQuantity || 0),
    0
  );

  const FilterButton = ({ value, label }) => {
    const active = filter === value;
    return (
      <Button
        onClick={() => setFilter(value)}
        variant={active ? "contained" : "outlined"}
        sx={{
          borderRadius: 999,
          fontWeight: 900,
          textTransform: "none",
          px: 2,
        }}
      >
        {label}
      </Button>
    );
  };

  const filteredOrders = orders.filter((order) => {
    if (!searchId.trim()) return true;
    const id = String(order.orderId ?? "");
    return id.includes(searchId.trim());
  });

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          mb: 3,
          borderRadius: 3,
          border: "1px solid rgba(0,0,0,0.08)",
          boxShadow: "0 14px 50px rgba(0,0,0,0.06)",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          gap={2}
        >
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.4 }}>
              My Orders
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.4 }}>
              Track your purchases, payments, and delivery updates
            </Typography>
          </Box>

          <Box sx={{ width: { xs: "100%", sm: 340 } }}>
            <TextField
              fullWidth
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Search by Order ID..."
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon />
                  </InputAdornment>
                ),
                endAdornment: searchId ? (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setSearchId("")} size="small">
                      <CloseRoundedIcon />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  fontWeight: 900,
                },
              }}
            />
          </Box>
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="flex-start"
          gap={1.2}
        >
          <Typography sx={{ fontWeight: 900, color: "text.secondary", minWidth: 80 }}>
            Filter by :
          </Typography>

          <FormControl size="small" sx={{ width: { xs: "100%", sm: 260 } }}>
            <Select
              value={filter ?? "ALL"}
              onChange={(e) => {
                const val = e.target.value;
                setFilter(val === "ALL" ? null : val);
              }}
              sx={{
                borderRadius: 2,
                fontWeight: 900,
                bgcolor: "#fff",
              }}
            >
              <MenuItem value="ALL">All Status</MenuItem>
              <MenuItem value="CREATED">Created</MenuItem>
              <MenuItem value="PAYMENT_PENDING">Payment Pending</MenuItem>
              <MenuItem value="PAID">Paid</MenuItem>
              <MenuItem value="SHIPPED">Shipped</MenuItem>
              <MenuItem value="DELIVERED">Delivered</MenuItem>
              <MenuItem value="CANCELLED">Cancelled</MenuItem>
              <MenuItem value="REFUND_INITIATED">Refund Initiated</MenuItem>
              <MenuItem value="REFUNDED">Refunded</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {filteredOrders.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: 3,
            border: "1px solid rgba(0,0,0,0.08)",
            textAlign: "center",
            boxShadow: "0 14px 50px rgba(0,0,0,0.06)",
          }}
        >
          <ShoppingBagOutlinedIcon sx={{ fontSize: 54, opacity: 0.7 }} />
          <Typography variant="h6" sx={{ fontWeight: 900, mt: 1 }}>
            No orders found
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.6 }}>
            Start shopping and your orders will appear here.
          </Typography>
          <Button
            variant="contained"
            sx={{
              mt: 2.5,
              px: 4,
              py: 1.2,
              borderRadius: 2,
              fontWeight: 900,
              textTransform: "none",
            }}
            onClick={() => navigate("/products")}
          >
            Continue Shopping
          </Button>
        </Paper>
      ) : (
        <Stack spacing={2}>
          {filteredOrders.map((order) => (
            <Card
              key={order.orderId}
              elevation={0}
              sx={{
                borderRadius: 3,
                border: "1px solid rgba(0,0,0,0.08)",
                boxShadow: "0 14px 50px rgba(0,0,0,0.06)",
                overflow: "hidden",
              }}
            >
              <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  gap={1.5}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: "1.05rem" }}>
                      Order #{order.orderId}
                    </Typography>

                    <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.2 }}>
                      Placed on {formatDateLong(order.createdAt)}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography
                      sx={{
                        fontWeight: 800,
                        fontSize: "0.95rem",
                        color: "text.secondary",
                      }}
                    >
                      Status :
                    </Typography>

                    <Chip
                      label={STATUS_LABELS[order.status] || order.status}
                      color={getChipColor(order.status)}
                      variant="outlined"
                      sx={{ borderRadius: 999, fontWeight: 900, px: 0.8 }}
                    />
                  </Box>
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    border: "1px solid rgba(0,0,0,0.08)",
                    bgcolor: "rgba(0,0,0,0.02)",
                  }}
                >
                  <Stack spacing={1}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography sx={{ color: "text.secondary", fontWeight: 700 }}>
                        Total Items
                      </Typography>
                      <Typography sx={{ fontWeight: 900 }}>
                        {order.totalItems ?? "—"}
                      </Typography>
                    </Stack>

                    <Stack direction="row" justifyContent="space-between">
                      <Typography sx={{ color: "text.secondary", fontWeight: 700 }}>
                        Product Subtotal
                      </Typography>
                      <Typography sx={{ fontWeight: 900 }}>
                        {formatCurrency(order.subtotalAmount)}
                      </Typography>
                    </Stack>

                    <Stack direction="row" justifyContent="space-between">
                      <Typography sx={{ color: "text.secondary", fontWeight: 700 }}>
                        Shipping Fee
                      </Typography>
                      <Typography sx={{ fontWeight: 900 }}>
                        {Number(order.shippingFee) === 0
                          ? "Free"
                          : formatCurrency(order.shippingFee)}
                      </Typography>
                    </Stack>

                    <Divider sx={{ my: 0.5 }} />

                    <Stack direction="row" justifyContent="space-between">
                      <Typography sx={{ fontWeight: 900 }}>
                        Total Amount
                      </Typography>
                      <Typography sx={{ fontWeight: 900 }}>
                        {formatCurrency(order.totalAmount)}
                      </Typography>
                    </Stack>
                  </Stack>
                </Box>

                <Divider sx={{ my: 2 }} />

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "stretch", sm: "center" }}
                  gap={1.5}
                >
                  <Stack direction="row" gap={1} flexWrap="wrap">
                    <Button
                      variant="outlined"
                      startIcon={<VisibilityOutlinedIcon />}
                      onClick={() => navigate(`/orders/${order.orderId}`)}
                      sx={{ borderRadius: 2, fontWeight: 900, textTransform: "none" }}
                    >
                      View Details
                    </Button>
                  </Stack>

                  <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="flex-end">
                    {(order.status === "CREATED" ||
                      order.status === "PAYMENT_PENDING" ||
                      order.status === "PAID") && (
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<CancelRoundedIcon />}
                          onClick={() => handleCancelOrder(order.orderId)}
                          disabled={cancelLoading[order.orderId]}
                          sx={{ borderRadius: 2, fontWeight: 900, textTransform: "none" }}
                        >
                          {cancelLoading[order.orderId] ? "Cancelling..." : "Cancel"}
                        </Button>
                      )}

                    {order.status === "DELIVERED" && (
                      <Button
                        variant="outlined"
                        color="warning"
                        startIcon={<ReplayRoundedIcon />}
                        onClick={() => handleOpenReturnDialog(order.orderId)}
                        sx={{ borderRadius: 2, fontWeight: 900, textTransform: "none" }}
                      >
                        Request Product Return
                      </Button>
                    )}

                    {order.status === "REFUND_INITIATED" && (
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: "0.9rem",
                          color: "#e65100",
                        }}
                      >
                        Refund Processing...
                      </Typography>
                    )}

                    {order.refundRequested && order.status !== "DELIVERED" && (
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: "0.9rem",
                          color: "#e65100",
                        }}
                      >
                        Refund Processing...
                      </Typography>
                    )}
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
      <Snackbar
        open={toast.open}
        autoHideDuration={2500}
        onClose={closeToast}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={closeToast}
          severity={toast.severity}
          variant="filled"
          sx={{ fontWeight: 900, borderRadius: 2 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>

      {/* ====================== PARTIAL RETURN REQUEST DIALOG ====================== */}
      <Dialog
        open={returnDialogOpen}
        onClose={closeReturnDialog}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle sx={{ fontWeight: 900 }}>
          Request Product Return
          {returnOrder?.orderId ? ` — Order #${returnOrder.orderId}` : ""}
        </DialogTitle>

        <DialogContent dividers>
          {returnLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
              <CircularProgress />
            </Box>
          ) : returnItems.length === 0 ? (
            <Alert severity="info">No products were found in this order.</Alert>
          ) : (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                Select the products and quantities you want to return.
                Shipping fees are not refundable.
              </Alert>

              <Stack spacing={2}>
                {returnItems.map((item) => (
                  <Paper
                    key={item.orderItemId}
                    variant="outlined"
                    sx={{ p: 2, borderRadius: 2 }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={2}
                      alignItems={{ xs: "flex-start", sm: "center" }}
                    >
                      {item.imageUrl && (
                        <Box
                          component="img"
                          src={item.imageUrl}
                          alt={item.productName || "Product"}
                          sx={{
                            width: 76,
                            height: 90,
                            objectFit: "cover",
                            borderRadius: 1.5,
                            bgcolor: "#f7f7f7",
                          }}
                        />
                      )}

                      <Box sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 900 }}>
                          {item.productName || "Product"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Color: {item.selectedColor || "—"} · Size: {item.selectedSize || "—"}
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                          Unit price: {formatCurrency(item.priceAtPurchase)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Ordered quantity: {item.quantity}
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{
                            mt: 0.5,
                            fontWeight: 800,
                            color: item.remainingQuantity > 0 ? "success.main" : "error.main",
                          }}
                        >
                          Remaining return quantity: {item.remainingQuantity}
                        </Typography>
                      </Box>

                      <Box sx={{ minWidth: { xs: "100%", sm: 150 } }}>
                        <Typography
                          variant="caption"
                          sx={{ fontWeight: 800, display: "block", mb: 0.5 }}
                        >
                          Return quantity
                        </Typography>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          disabled={item.remainingQuantity === 0}
                          value={item.returnQuantity}
                          onChange={(e) =>
                            handleReturnQuantityChange(item.orderItemId, e.target.value)
                          }
                          inputProps={{
                            min: 0,
                            max: item.remainingQuantity,
                            step: 1,
                          }}
                        />
                      </Box>

                      <Typography
                        sx={{
                          fontWeight: 900,
                          minWidth: { sm: 120 },
                          textAlign: { sm: "right" },
                        }}
                      >
                        {formatCurrency(
                          Number(item.priceAtPurchase || 0) * Number(item.returnQuantity || 0)
                        )}
                      </Typography>
                    </Stack>
                  </Paper>
                ))}
              </Stack>

              <Paper
                elevation={0}
                sx={{
                  mt: 2.5,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: "rgba(0,0,0,0.03)",
                }}
              >
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontWeight: 800 }}>
                    Estimated product refund
                  </Typography>
                  <Typography sx={{ fontWeight: 900 }}>
                    {formatCurrency(estimatedRefund)}
                  </Typography>
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mt: 0.7 }}
                >
                  Final refund is calculated by the server using original purchase prices.
                  Shipping is excluded.
                </Typography>
              </Paper>
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={closeReturnDialog}
            disabled={returnSubmitting}
            sx={{ fontWeight: 800, textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmitReturnRequest}
            disabled={
              returnLoading ||
              returnSubmitting ||
              returnItems.length === 0 ||
              !returnItems.some((item) => item.returnQuantity > 0)
            }
            sx={{ borderRadius: 2, fontWeight: 900, textTransform: "none" }}
          >
            {returnSubmitting ? "Submitting..." : "Submit Return Request"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmBox.open} onClose={closeConfirm} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 900 }}>{confirmBox.title}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontWeight: 600 }}>
            {confirmBox.message}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={closeConfirm}
            variant="outlined"
            sx={{ borderRadius: 2, fontWeight: 900, textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmYes}
            variant="contained"
            color="warning"
            sx={{ borderRadius: 2, fontWeight: 900, textTransform: "none" }}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Orders;