
import {
  Container,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  Pagination,
  Select,
  MenuItem,
  CircularProgress,
  FormControl,
  InputLabel,
  Chip,
  Stack,
  Divider,
  IconButton,
  Tooltip,
  TextField,
  InputAdornment,
  Button,
  Alert,
} from "@mui/material";

import { useEffect, useMemo, useState } from "react";
import { adminOrderService } from "../api/services";
import { isAdmin } from "../utils/authUtils";
import { useNavigate } from "react-router-dom";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";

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

const RETURN_STATUS_LABELS = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  RECEIVED: "Received",
  COMPLETED: "Completed",
};

const RETURN_STATUS_COLORS = {
  REQUESTED: "#e65100",
  APPROVED: "#1565c0",
  REJECTED: "#b71c1c",
  RECEIVED: "#006064",
  COMPLETED: "#1b5e20",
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

  return d.toLocaleDateString("tr-TR");
};

const StatusChip = ({ status }) => {
  const palette = STATUS_COLORS[status] || STATUS_COLORS.CREATED;
  const label = STATUS_LABELS[status] || status || "—";

  return (
    <Chip
      label={label}
      variant="outlined"
      sx={{
        height: 28,
        borderRadius: 999,
        fontWeight: 900,
        fontSize: "0.78rem",
        letterSpacing: 0.2,
        color: palette.text,
        borderColor: "rgba(0,0,0,0.15)",
        bgcolor: "rgba(0,0,0,0.02)",
      }}
    />
  );
};

const RefundChip = ({ refundRequested }) => {
  if (!refundRequested) {
    return (
      <Chip
        label="No"
        variant="outlined"
        sx={{
          height: 28,
          borderRadius: 999,
          fontWeight: 900,
          fontSize: "0.78rem",
          bgcolor: "rgba(76,175,80,0.10)",
          borderColor: "rgba(76,175,80,0.35)",
          color: "#1b5e20",
        }}
      />
    );
  }

  return (
    <Chip
      label="Yes"
      variant="outlined"
      sx={{
        height: 28,
        borderRadius: 999,
        fontWeight: 900,
        fontSize: "0.78rem",
        bgcolor: "rgba(255,111,0,0.10)",
        borderColor: "rgba(255,111,0,0.35)",
        color: "#e65100",
      }}
    />
  );
};

const ReturnStatusChip = ({ status }) => (
  <Chip
    label={RETURN_STATUS_LABELS[status] || status || "—"}
    variant="outlined"
    sx={{
      height: 28,
      borderRadius: 999,
      fontWeight: 900,
      fontSize: "0.78rem",
      color: RETURN_STATUS_COLORS[status] || "#616161",
      borderColor: "rgba(0,0,0,0.15)",
      bgcolor: "rgba(0,0,0,0.02)",
    }}
  />
);

const AdminOrders = () => {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  // Return requests
  const [returnRequests, setReturnRequests] = useState([]);
  const [returnsLoading, setReturnsLoading] = useState(true);
  const [returnActionLoading, setReturnActionLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin()) {
      alert("You are not authorized to access this page");
      navigate("/");
      return;
    }

    fetchOrders();
    fetchReturnRequests();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);

      const filters = {};
      if (statusFilter) filters.status = statusFilter;

      const res = await adminOrderService.getAllOrders(
        page - 1,
        10,
        filters
      );

      setOrders(res.data.content || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (error) {
      alert(error.response?.data?.message || "Failed to load orders");
      setOrders([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  // Admin: Bütün iade taleplerini getirir.
  const fetchReturnRequests = async () => {
    try {
      setReturnsLoading(true);

      const res = await adminOrderService.getAllReturnRequests();

      setReturnRequests(res.data || []);
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Failed to load return requests"
      );

      setReturnRequests([]);
    } finally {
      setReturnsLoading(false);
    }
  };

  // İade işleminden sonra listeyi yeniler.
  const handleReturnAction = async (action, successMessage) => {
    try {
      setReturnActionLoading(true);

      await action();

      alert(successMessage);

      await fetchReturnRequests();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Return operation failed"
      );
    } finally {
      setReturnActionLoading(false);
    }
  };

  const handleApproveReturn = (returnRequestId) => {
    handleReturnAction(
      () =>
        adminOrderService.approveReturnRequest(returnRequestId),
      "Return request approved successfully."
    );
  };

  const handleRejectReturn = (returnRequestId) => {
    if (!window.confirm("Are you sure you want to reject this return request?")) {
      return;
    }

    handleReturnAction(
      () =>
        adminOrderService.rejectReturnRequest(returnRequestId),
      "Return request rejected."
    );
  };

  const handleMarkReceived = (returnItemId) => {
    handleReturnAction(
      () =>
        adminOrderService.markReturnItemReceived(returnItemId),
      "Returned item marked as received."
    );
  };

  const handleInspectReturn = (returnItemId, restockable) => {
    const message = restockable
      ? "This item will be added back to stock. Continue?"
      : "This item will NOT be added back to stock. Continue?";

    if (!window.confirm(message)) return;

    handleReturnAction(
      () =>
        adminOrderService.inspectReturnItem(
          returnItemId,
          restockable
        ),
      "Product inspection saved successfully."
    );
  };

  const handleCompleteReturn = (returnRequestId) => {
    if (!window.confirm("Complete this return and process the refund?")) {
      return;
    }

    handleReturnAction(
      () =>
        adminOrderService.completeReturnRequest(returnRequestId),
      "Return completed and refund processed successfully."
    );
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return orders;

    return orders.filter((o) => {
      const orderId = String(o.orderId ?? "").toLowerCase();
      const userId = String(o.userId ?? "").toLowerCase();
      const username = String(
        o.userBasicDTO?.username ?? ""
      ).toLowerCase();

      return (
        orderId.includes(q) ||
        userId.includes(q) ||
        username.includes(q)
      );
    });
  }, [orders, search]);

  if (loading && orders.length === 0) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "calc(100vh - 64px)",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        bgcolor: "rgba(0,0,0,0.015)",
        minHeight: "calc(100vh - 64px)",
      }}
    >
      <Container maxWidth="xl" sx={{ py: { xs: 2.5, md: 4 } }}>
        {/* ====================== ORDERS ====================== */}

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.2, md: 3 },
            mb: 3,
            borderRadius: 4,
            bgcolor: "rgba(255,255,255,0.92)",
            border: "1px solid rgba(0,0,0,0.08)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "flex-start", md: "center" }}
            justifyContent="space-between"
            gap={2}
          >
            <Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 900,
                  letterSpacing: -0.3,
                  color: "#111827",
                }}
              >
                Orders
              </Typography>

              <Typography
                variant="body2"
                sx={{
                  color: "text.secondary",
                  mt: 0.5,
                  fontWeight: 700,
                }}
              >
                Manage and track customer orders
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              gap={1.6}
              alignItems="flex-end"
              sx={{ width: { xs: "100%", md: "auto" } }}
            >
              <Box sx={{ width: { xs: "100%", sm: 360 } }}>
                <Typography
                  sx={{
                    fontSize: "0.78rem",
                    fontWeight: 900,
                    color: "text.secondary",
                    mb: 0.6,
                  }}
                >
                  Search
                </Typography>

                <TextField
                  size="small"
                  placeholder="Order ID / User ID / Username..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  fullWidth
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>

              <Box sx={{ width: { xs: "100%", sm: 220 } }}>
                <Typography
                  sx={{
                    fontSize: "0.78rem",
                    fontWeight: 900,
                    color: "text.secondary",
                    mb: 0.6,
                  }}
                >
                  Filter by Status
                </Typography>

                <FormControl size="small" fullWidth>
                  <InputLabel>Status</InputLabel>

                  <Select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                      setSearch("");
                    }}
                    label="Status"
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="CREATED">Created</MenuItem>
                    <MenuItem value="PAYMENT_PENDING">
                      Payment Pending
                    </MenuItem>
                    <MenuItem value="PAID">Paid</MenuItem>
                    <MenuItem value="SHIPPED">Shipped</MenuItem>
                    <MenuItem value="DELIVERED">Delivered</MenuItem>
                    <MenuItem value="CANCELLED">Cancelled</MenuItem>
                    <MenuItem value="REFUND_INITIATED">
                      Refund Initiated
                    </MenuItem>
                    <MenuItem value="REFUNDED">Refunded</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Stack>
          </Stack>

          <Divider sx={{ mt: 2.5 }} />
        </Paper>

        <Paper
          elevation={0}
          sx={{
            borderRadius: 4,
            border: "1px solid rgba(0,0,0,0.08)",
            overflow: "hidden",
            boxShadow: "0 12px 40px rgba(0,0,0,0.06)",
            bgcolor: "rgba(255,255,255,0.92)",
            mb: 5,
          }}
        >
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "rgba(0,0,0,0.03)" }}>
                  <TableCell sx={{ fontWeight: 900 }}>Order</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>User</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>
                    Product Subtotal
                  </TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>
                    Shipping Fee
                  </TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>
                    Total Amount
                  </TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>
                    Refund Request
                  </TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 900 }} align="right">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                      <Typography sx={{ fontWeight: 900, mb: 0.5 }}>
                        No orders found
                      </Typography>

                      <Typography
                        variant="body2"
                        sx={{ color: "text.secondary", fontWeight: 700 }}
                      >
                        Try different Order ID / User ID / Username
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOrders.map((order) => (
                    <TableRow
                      key={order.orderId}
                      hover
                      sx={{
                        "& td": { py: 1.6 },
                      }}
                    >
                      <TableCell sx={{ fontWeight: 900 }}>
                        #{order.orderId}
                      </TableCell>

                      <TableCell>
                        <Typography sx={{ fontWeight: 900, color: "#111827" }}>
                          {order.userBasicDTO?.username || "—"}
                        </Typography>

                        <Typography
                          sx={{
                            fontWeight: 700,
                            fontSize: "0.85rem",
                            color: "text.secondary",
                            mt: 0.2,
                          }}
                        >
                          ID: {order.userId ?? "—"}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ fontWeight: 800 }}>
                        {formatCurrency(order.subtotalAmount)}
                      </TableCell>

                      <TableCell sx={{ fontWeight: 800 }}>
                        {Number(order.shippingFee ?? 0) === 0
                          ? "Free"
                          : formatCurrency(order.shippingFee)}
                      </TableCell>

                      <TableCell sx={{ fontWeight: 900 }}>
                        {formatCurrency(order.totalAmount)}
                      </TableCell>

                      <TableCell>
                        <StatusChip status={order.status} />
                      </TableCell>

                      <TableCell>
                        <RefundChip
                          refundRequested={order.refundRequested}
                        />
                      </TableCell>

                      <TableCell
                        sx={{
                          color: "text.secondary",
                          fontWeight: 700,
                        }}
                      >
                        {formatDate(order.createdAt)}
                      </TableCell>

                      <TableCell align="right">
                        <Tooltip title="View Details">
                          <IconButton
                            onClick={() =>
                              navigate(`/admin/orders/${order.orderId}`)
                            }
                            sx={{
                              borderRadius: 2,
                              border: "1px solid rgba(0,0,0,0.12)",
                              bgcolor: "rgba(0,0,0,0.02)",
                            }}
                          >
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {totalPages > 1 && (
            <Box sx={{ p: 2, display: "flex", justifyContent: "center" }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(e, value) => setPage(value)}
                color="primary"
              />
            </Box>
          )}
        </Paper>

        {/* ====================== RETURN REQUESTS ====================== */}

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            borderRadius: 4,
            border: "1px solid rgba(0,0,0,0.08)",
            boxShadow: "0 12px 40px rgba(0,0,0,0.06)",
            bgcolor: "rgba(255,255,255,0.92)",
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
                Return Requests
              </Typography>

              <Typography
                variant="body2"
                sx={{
                  color: "text.secondary",
                  mt: 0.5,
                  fontWeight: 700,
                }}
              >
                Review and manage customer return requests
              </Typography>
            </Box>

            <Button
              variant="outlined"
              onClick={fetchReturnRequests}
              disabled={returnsLoading || returnActionLoading}
              sx={{
                borderRadius: 2,
                fontWeight: 800,
                textTransform: "none",
              }}
            >
              Refresh Returns
            </Button>
          </Stack>

          <Divider sx={{ my: 2.5 }} />

          {returnsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
              <CircularProgress />
            </Box>
          ) : returnRequests.length === 0 ? (
            <Alert severity="info">
              There are no return requests yet.
            </Alert>
          ) : (
            <Stack spacing={2.5}>
              {returnRequests.map((request) => {
                const items = request.items || [];

                const allItemsInspected =
                  items.length > 0 &&
                  items.every((item) => item.restockable !== null);

                return (
                  <Paper
                    key={request.id}
                    variant="outlined"
                    sx={{
                      p: { xs: 1.8, md: 2.5 },
                      borderRadius: 3,
                      borderColor: "rgba(0,0,0,0.12)",
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      gap={1.5}
                    >
                      <Box>
                        <Typography
                          sx={{
                            fontWeight: 900,
                            fontSize: "1.05rem",
                            color: "#111827",
                          }}
                        >
                          Return Request #{request.id}
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{
                            color: "text.secondary",
                            fontWeight: 700,
                            mt: 0.4,
                          }}
                        >
                          Order #{request.orderId} ·{" "}
                          {formatDate(request.createdAt)}
                        </Typography>
                      </Box>

                      <ReturnStatusChip status={request.status} />
                    </Stack>

                    <Divider sx={{ my: 2 }} />

                    <Typography
                      sx={{
                        fontWeight: 900,
                        mb: 1.5,
                        color: "#374151",
                      }}
                    >
                      Returned Products
                    </Typography>

                    <Stack spacing={1.5}>
                      {items.map((item) => (
                        <Box
                          key={item.returnItemId}
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: "rgba(0,0,0,0.025)",
                            border: "1px solid rgba(0,0,0,0.06)",
                          }}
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
                                  borderRadius: 2,
                                  bgcolor: "#fff",
                                }}
                              />
                            )}

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography sx={{ fontWeight: 900 }}>
                                {item.productName || "Product"}
                              </Typography>

                              <Typography
                                variant="body2"
                                sx={{ color: "text.secondary", mt: 0.4 }}
                              >
                                Color: {item.selectedColor || "—"} · Size:{" "}
                                {item.selectedSize || "—"}
                              </Typography>

                              <Typography
                                variant="body2"
                                sx={{ color: "text.secondary" }}
                              >
                                Quantity: {item.requestedQuantity}
                              </Typography>

                              <Typography
                                variant="body2"
                                sx={{ fontWeight: 800, mt: 0.5 }}
                              >
                                Refund: {formatCurrency(item.refundAmount)}
                              </Typography>

                              <Stack
                                direction="row"
                                spacing={1}
                                flexWrap="wrap"
                                useFlexGap
                                sx={{ mt: 1 }}
                              >
                                <Chip
                                  size="small"
                                  label={
                                    item.received
                                      ? "Received"
                                      : "Not Received"
                                  }
                                  color={item.received ? "success" : "default"}
                                  variant="outlined"
                                />

                                {item.restockable !== null && (
                                  <Chip
                                    size="small"
                                    label={
                                      item.restockable
                                        ? "Restockable"
                                        : "Not Restockable"
                                    }
                                    color={
                                      item.restockable ? "success" : "warning"
                                    }
                                    variant="outlined"
                                  />
                                )}

                                {item.completed && (
                                  <Chip
                                    size="small"
                                    label="Refund Completed"
                                    color="success"
                                  />
                                )}
                              </Stack>
                            </Box>

                            <Stack
                              direction="row"
                              flexWrap="wrap"
                              useFlexGap
                              gap={1}
                              sx={{
                                maxWidth: { sm: 260 },
                                justifyContent: { sm: "flex-end" },
                              }}
                            >
                              {request.status === "APPROVED" &&
                                !item.received && (
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    disabled={returnActionLoading}
                                    onClick={() =>
                                      handleMarkReceived(item.returnItemId)
                                    }
                                    sx={{
                                      textTransform: "none",
                                      fontWeight: 800,
                                    }}
                                  >
                                    Mark Received
                                  </Button>
                                )}

                              {request.status === "RECEIVED" &&
                                item.received &&
                                item.restockable === null && (
                                  <>
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      color="success"
                                      disabled={returnActionLoading}
                                      onClick={() =>
                                        handleInspectReturn(
                                          item.returnItemId,
                                          true
                                        )
                                      }
                                      sx={{
                                        textTransform: "none",
                                        fontWeight: 800,
                                      }}
                                    >
                                      Restock
                                    </Button>

                                    <Button
                                      size="small"
                                      variant="outlined"
                                      color="warning"
                                      disabled={returnActionLoading}
                                      onClick={() =>
                                        handleInspectReturn(
                                          item.returnItemId,
                                          false
                                        )
                                      }
                                      sx={{
                                        textTransform: "none",
                                        fontWeight: 800,
                                      }}
                                    >
                                      Do Not Restock
                                    </Button>
                                  </>
                                )}
                            </Stack>
                          </Stack>
                        </Box>
                      ))}
                    </Stack>

                    <Divider sx={{ my: 2 }} />

                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="flex-end"
                      gap={1}
                    >
                      {request.status === "REQUESTED" && (
                        <>
                          <Button
                            variant="outlined"
                            color="error"
                            disabled={returnActionLoading}
                            onClick={() => handleRejectReturn(request.id)}
                            sx={{
                              borderRadius: 2,
                              fontWeight: 800,
                              textTransform: "none",
                            }}
                          >
                            Reject Request
                          </Button>

                          <Button
                            variant="contained"
                            color="success"
                            disabled={returnActionLoading}
                            onClick={() => handleApproveReturn(request.id)}
                            sx={{
                              borderRadius: 2,
                              fontWeight: 800,
                              textTransform: "none",
                            }}
                          >
                            Approve Request
                          </Button>
                        </>
                      )}

                      {request.status === "RECEIVED" &&
                        allItemsInspected && (
                          <Button
                            variant="contained"
                            color="success"
                            disabled={returnActionLoading}
                            onClick={() => handleCompleteReturn(request.id)}
                            sx={{
                              borderRadius: 2,
                              fontWeight: 800,
                              textTransform: "none",
                            }}
                          >
                            Complete Return & Refund
                          </Button>
                        )}
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </Paper>
      </Container>
    </Box>
  );
};

export default AdminOrders;
