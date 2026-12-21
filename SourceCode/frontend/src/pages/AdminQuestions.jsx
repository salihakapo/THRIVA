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
    TextField,
    MenuItem,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    Alert,
    Chip,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { productQuestionService } from "../api/services";

function AdminQuestions() {
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [selectedQuestion, setSelectedQuestion] = useState(null);
    const [answer, setAnswer] = useState("");
    const [answerLoading, setAnswerLoading] = useState(false);
    const [answerError, setAnswerError] = useState("");

    const fetchQuestions = async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await productQuestionService.getAllQuestionsForAdmin();

            setQuestions(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Product questions could not be loaded."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchQuestions();
    }, []);

    const filteredQuestions = useMemo(() => {
        return questions.filter((question) => {
            const search = searchTerm.toLowerCase();

            const matchesSearch =
                (question.username || "").toLowerCase().includes(search) ||
                (question.productName || "").toLowerCase().includes(search) ||
                (question.question || "").toLowerCase().includes(search);

            const isAnswered =
                Boolean(question.answer && question.answer.trim());

            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "answered" && isAnswered) ||
                (statusFilter === "pending" && !isAnswered);

            return matchesSearch && matchesStatus;
        });
    }, [questions, searchTerm, statusFilter]);

    const handleOpenAnswer = (question) => {
        setSelectedQuestion(question);
        setAnswer(question.answer || "");
        setAnswerError("");
    };

    const handleCloseDialog = () => {
        if (answerLoading) return;

        setSelectedQuestion(null);
        setAnswer("");
        setAnswerError("");
    };

    const handleSubmitAnswer = async () => {
        if (!selectedQuestion) return;

        if (!answer.trim()) {
            setAnswerError("Please enter an answer.");
            return;
        }

        try {
            setAnswerLoading(true);
            setAnswerError("");
            setError("");

            const response =
                await productQuestionService.answerQuestion(
                    selectedQuestion.id,
                    answer.trim()
                );

            setQuestions((previous) =>
                previous.map((question) =>
                    question.id === selectedQuestion.id
                        ? response.data
                        : question
                )
            );

            setSelectedQuestion(null);
            setAnswer("");
            setSuccess("Answer saved successfully.");
        } catch (err) {
            setAnswerError(
                err.response?.data?.message ||
                "Answer could not be saved. Please try again."
            );
        } finally {
            setAnswerLoading(false);
        }
    };

    const answeredCount = questions.filter(
        (question) => question.answer && question.answer.trim()
    ).length;

    const pendingCount = questions.length - answeredCount;

    return (
        <Container maxWidth="xl" sx={{ py: 5 }}>
            <Box sx={{ mb: 4 }}>
                <Typography
                    variant="h4"
                    sx={{ fontWeight: 600, letterSpacing: 1 }}
                >
                    Product Questions
                </Typography>

                <Typography color="text.secondary" sx={{ mt: 1 }}>
                    Manage customer questions and respond to product inquiries.
                </Typography>
            </Box>

            {/* SUMMARY AND FILTERS */}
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
                    <Box sx={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        <Box>
                            <Typography variant="body2" color="text.secondary">
                                Total Questions
                            </Typography>
                            <Typography variant="h4" sx={{ fontWeight: 600 }}>
                                {questions.length}
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="body2" color="text.secondary">
                                Answered
                            </Typography>
                            <Typography variant="h4" sx={{ fontWeight: 600 }}>
                                {answeredCount}
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="body2" color="text.secondary">
                                Pending
                            </Typography>
                            <Typography variant="h4" sx={{ fontWeight: 600 }}>
                                {pendingCount}
                            </Typography>
                        </Box>
                    </Box>

                    <Box
                        sx={{
                            display: "flex",
                            gap: 2,
                            flexWrap: "wrap",
                        }}
                    >
                        <TextField
                            size="small"
                            placeholder="Search questions..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <SearchIcon
                                        sx={{
                                            mr: 1,
                                            color: "text.secondary",
                                        }}
                                    />
                                ),
                            }}
                        />

                        <TextField
                            select
                            size="small"
                            label="Status"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            sx={{ minWidth: 150 }}
                        >
                            <MenuItem value="all">All Questions</MenuItem>
                            <MenuItem value="pending">Pending</MenuItem>
                            <MenuItem value="answered">Answered</MenuItem>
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

            {/* QUESTIONS TABLE */}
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
                            <TableCell><strong>Question</strong></TableCell>
                            <TableCell><strong>Date</strong></TableCell>
                            <TableCell><strong>Status</strong></TableCell>
                            <TableCell align="center">
                                <strong>Action</strong>
                            </TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    <CircularProgress size={30} />
                                </TableCell>
                            </TableRow>
                        ) : filteredQuestions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    No questions found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredQuestions.map((question) => {
                                const isAnswered = Boolean(
                                    question.answer && question.answer.trim()
                                );

                                return (
                                    <TableRow key={question.id} hover>
                                        <TableCell>
                                            <Typography fontWeight={600}>
                                                {question.username || "-"}
                                            </Typography>
                                        </TableCell>

                                        <TableCell>
                                            <Typography fontWeight={600}>
                                                {question.productName || "-"}
                                            </Typography>
                                        </TableCell>

                                        <TableCell sx={{ maxWidth: 380 }}>
                                            <Typography
                                                variant="body2"
                                                sx={{ overflowWrap: "anywhere" }}
                                            >
                                                {question.question}
                                            </Typography>
                                        </TableCell>

                                        <TableCell>
                                            {question.createdAt
                                                ? new Date(
                                                    question.createdAt
                                                ).toLocaleDateString("tr-TR")
                                                : "-"}
                                        </TableCell>

                                        <TableCell>
                                            <Chip
                                                label={
                                                    isAnswered
                                                        ? "Answered"
                                                        : "Pending"
                                                }
                                                color={
                                                    isAnswered
                                                        ? "success"
                                                        : "warning"
                                                }
                                                size="small"
                                                variant="outlined"
                                            />
                                        </TableCell>

                                        <TableCell align="center">
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                onClick={() =>
                                                    handleOpenAnswer(question)
                                                }
                                                sx={{
                                                    textTransform: "none",
                                                    borderColor: "#b89c8a",
                                                    color: "#765d4c",
                                                }}
                                            >
                                                {isAnswered
                                                    ? "View / Edit Answer"
                                                    : "Answer"}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Box sx={{ mt: 2 }}>
                <Chip
                    label={`Showing ${filteredQuestions.length} of ${questions.length} questions`}
                    variant="outlined"
                />
            </Box>

            {/* ANSWER DIALOG */}
            <Dialog
                open={Boolean(selectedQuestion)}
                onClose={handleCloseDialog}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>
                    Answer Product Question
                </DialogTitle>

                <DialogContent>
                    {selectedQuestion && (
                        <Box sx={{ pt: 1 }}>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 0.5 }}
                            >
                                Product
                            </Typography>

                            <Typography fontWeight={600} sx={{ mb: 2 }}>
                                {selectedQuestion.productName || "-"}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 0.5 }}
                            >
                                Customer
                            </Typography>

                            <Typography fontWeight={600} sx={{ mb: 2 }}>
                                {selectedQuestion.username || "-"}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 0.5 }}
                            >
                                Customer Question
                            </Typography>

                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2,
                                    mb: 3,
                                    backgroundColor: "#f8f5f2",
                                    borderRadius: 2,
                                }}
                            >
                                <Typography sx={{ overflowWrap: "anywhere" }}>
                                    {selectedQuestion.question}
                                </Typography>
                            </Paper>

                            {selectedQuestion.answeredByUsername && (
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ display: "block", mb: 1 }}
                                >
                                    Previously answered by:{" "}
                                    {selectedQuestion.answeredByUsername}
                                </Typography>
                            )}

                            <TextField
                                fullWidth
                                multiline
                                minRows={4}
                                maxRows={8}
                                label="Your Answer"
                                placeholder="Write your answer to the customer..."
                                value={answer}
                                onChange={(e) => setAnswer(e.target.value)}
                                disabled={answerLoading}
                            />

                            {answerError && (
                                <Alert severity="error" sx={{ mt: 2 }}>
                                    {answerError}
                                </Alert>
                            )}
                        </Box>
                    )}
                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button
                        onClick={handleCloseDialog}
                        disabled={answerLoading}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={handleSubmitAnswer}
                        disabled={answerLoading}
                        sx={{
                            backgroundColor: "#765d4c",
                            "&:hover": {
                                backgroundColor: "#5f493b",
                            },
                        }}
                    >
                        {answerLoading ? (
                            <CircularProgress size={22} color="inherit" />
                        ) : (
                            "Save Answer"
                        )}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
}

export default AdminQuestions;
