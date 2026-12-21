import React, { useEffect, useMemo, useState } from "react";
import {
    Box,
    Container,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Rating,
    TextField,
    MenuItem,
    Button,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    Alert,
    Chip,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SearchIcon from "@mui/icons-material/Search";
import { reviewService } from "../api/services";

function AdminReviews() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [ratingFilter, setRatingFilter] = useState("all");

    const [selectedReview, setSelectedReview] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const fetchReviews = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await reviewService.getAllReviewsForAdmin();
            setReviews(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Reviews could not be loaded."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReviews();
    }, []);

    const filteredReviews = useMemo(() => {
        return reviews.filter((review) => {
            const search = searchTerm.toLowerCase();

            const matchesSearch =
                (review.username || "").toLowerCase().includes(search) ||
                (review.title || "").toLowerCase().includes(search) ||
                (review.comment || "").toLowerCase().includes(search);

            const matchesRating =
                ratingFilter === "all" ||
                review.rating === Number(ratingFilter);

            return matchesSearch && matchesRating;
        });
    }, [reviews, searchTerm, ratingFilter]);

    const handleDeleteReview = async () => {
        if (!selectedReview) return;

        try {
            setDeleteLoading(true);
            setError("");

            await reviewService.deleteReviewAsAdmin(selectedReview.id);

            setReviews((prev) =>
                prev.filter((review) => review.id !== selectedReview.id)
            );

            setSelectedReview(null);
            setSuccess("Review deleted successfully.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Review could not be deleted."
            );
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <Container maxWidth="xl" sx={{ py: 5 }}>
            <Box sx={{ mb: 4 }}>
                <Typography
                    variant="h4"
                    sx={{ fontWeight: 600, letterSpacing: 1 }}
                >
                    Review Management
                </Typography>

                <Typography color="text.secondary" sx={{ mt: 1 }}>
                    Manage customer reviews and feedback.
                </Typography>
            </Box>

            <Paper
                elevation={0}
                sx={{
                    p: 3,
                    mb: 3,
                    border: "1px solid #e8e1dc",
                    borderRadius: 2,
                }}
            >
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 2,
                    }}
                >
                    <Box>
                        <Typography variant="body2" color="text.secondary">
                            Total Reviews
                        </Typography>

                        <Typography variant="h4" sx={{ fontWeight: 600 }}>
                            {reviews.length}
                        </Typography>
                    </Box>

                    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                        <TextField
                            size="small"
                            placeholder="Search reviews..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />
                                ),
                            }}
                        />

                        <TextField
                            select
                            size="small"
                            label="Rating"
                            value={ratingFilter}
                            onChange={(e) => setRatingFilter(e.target.value)}
                            sx={{ minWidth: 130 }}
                        >
                            <MenuItem value="all">All Ratings</MenuItem>
                            {[5, 4, 3, 2, 1].map((rating) => (
                                <MenuItem key={rating} value={String(rating)}>
                                    {rating} Stars
                                </MenuItem>
                            ))}
                        </TextField>
                    </Box>
                </Box>
            </Paper>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}

            {success && (
                <Alert
                    severity="success"
                    sx={{ mb: 2 }}
                    onClose={() => setSuccess("")}
                >
                    {success}
                </Alert>
            )}

            <TableContainer
                component={Paper}
                elevation={0}
                sx={{
                    border: "1px solid #e8e1dc",
                    borderRadius: 2,
                }}
            >
                <Table>
                    <TableHead sx={{ backgroundColor: "#f8f5f2" }}>
                        <TableRow>
                            <TableCell><strong>Customer</strong></TableCell>
                            <TableCell><strong>Product</strong></TableCell>
                            <TableCell><strong>Review</strong></TableCell>
                            <TableCell><strong>Rating</strong></TableCell>
                            <TableCell><strong>Date</strong></TableCell>
                            <TableCell align="center"><strong>Action</strong></TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    <CircularProgress size={30} />
                                </TableCell>
                            </TableRow>
                        ) : filteredReviews.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    No reviews found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredReviews.map((review) => (
                                <TableRow key={review.id} hover>
                                    <TableCell>
                                        <Typography fontWeight={600}>
                                            {review.username}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        <Typography fontWeight={600}>
                                            {review.productName || "-"}
                                        </Typography>
                                    </TableCell>

                                    <TableCell sx={{ maxWidth: 380 }}>
                                        <Typography fontWeight={600}>
                                            {review.title}
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                            sx={{
                                                mt: 0.5,
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {review.comment}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        <Rating
                                            value={review.rating}
                                            readOnly
                                            size="small"
                                        />
                                    </TableCell>

                                    <TableCell>
                                        {review.createdAt
                                            ? new Date(review.createdAt).toLocaleDateString("tr-TR")
                                            : "-"}
                                    </TableCell>

                                    <TableCell align="center">
                                        <IconButton
                                            color="error"
                                            onClick={() => setSelectedReview(review)}
                                            title="Delete review"
                                        >
                                            <DeleteOutlineIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Box sx={{ mt: 2 }}>
                <Chip
                    label={`Showing ${filteredReviews.length} of ${reviews.length} reviews`}
                    variant="outlined"
                />
            </Box>

            <Dialog
                open={Boolean(selectedReview)}
                onClose={() => !deleteLoading && setSelectedReview(null)}
            >
                <DialogTitle>Delete Review?</DialogTitle>

                <DialogContent>
                    Are you sure you want to permanently delete this customer review?
                    This action cannot be undone.
                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button
                        onClick={() => setSelectedReview(null)}
                        disabled={deleteLoading}
                    >
                        Cancel
                    </Button>

                    <Button
                        color="error"
                        variant="contained"
                        onClick={handleDeleteReview}
                        disabled={deleteLoading}
                    >
                        {deleteLoading ? "Deleting..." : "Delete"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
}

export default AdminReviews;
