const Review = require('../models/Review');
const Product = require('../models/Product');
const { asyncHandler, ApiError } = require('../middleware');

const getAllReviews = asyncHandler(async (req, res, next) => {
    let query;

    if (req.params.productId) {
        query = Review.find({ product: req.params.productId, isActive: true });
    } else {
        query = Review.find({ isActive: true });
    }

    if (req.query.sort) {
        const sortBy = req.query.sort.split(',').join(' ');
        query = query.sort(sortBy);
    } else {
        query = query.sort('-createdAt');
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    query = query.skip(skip).limit(limit);

    const reviews = await query.populate('product', 'name price').populate('user', 'name');

    const totalQuery = req.params.productId
        ? { product: req.params.productId, isActive: true }
        : { isActive: true };
    const total = await Review.countDocuments(totalQuery);

    res.status(200).json({
        success: true,
        count: reviews.length,
        total,
        page,
        pages: Math.ceil(total / limit),
        data: { reviews }
    });
});

const getReview = asyncHandler(async (req, res, next) => {
    const review = await Review.findById(req.params.id).populate('product', 'name price category');

    if (!review) {
        return next(new ApiError('Review not found', 404));
    }

    res.status(200).json({
        success: true,
        data: { review }
    });
});

const createReview = asyncHandler(async (req, res, next) => {
    req.body.product = req.params.productId;
    req.body.user = req.user.id;

    const product = await Product.findById(req.params.productId);
    if (!product) {
        return next(new ApiError('Product not found', 404));
    }

    const existingReview = await Review.findOne({
        product: req.params.productId,
        user: req.user.id
    });

    if (existingReview) {
        return next(new ApiError('You have already reviewed this product', 400));
    }

    const review = await Review.create(req.body);

    res.status(201).json({
        success: true,
        message: 'Review created successfully',
        data: { review }
    });
});

const updateReview = asyncHandler(async (req, res, next) => {
    let review = await Review.findById(req.params.id);

    if (!review) {
        return next(new ApiError('Review not found', 404));
    }

    if (review.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
        return next(new ApiError('You are not authorized to update this review', 403));
    }

    const allowedUpdates = ['title', 'comment', 'rating'];
    const updates = {};

    Object.keys(req.body).forEach((key) => {
        if (allowedUpdates.includes(key)) {
            updates[key] = req.body[key];
        }
    });

    review = await Review.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true
    });

    await Product.calculateAverageRating(review.product);

    res.status(200).json({
        success: true,
        message: 'Review updated successfully',
        data: { review }
    });
});

const deleteReview = asyncHandler(async (req, res, next) => {
    const review = await Review.findById(req.params.id);

    if (!review) {
        return next(new ApiError('Review not found', 404));
    }

    if (review.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
        return next(new ApiError('You are not authorized to delete this review', 403));
    }

    const productId = review.product;

    await Review.findByIdAndDelete(req.params.id);

    await Product.calculateAverageRating(productId);

    res.status(200).json({
        success: true,
        message: 'Review deleted successfully',
        data: {}
    });
});

const getMyReviews = asyncHandler(async (req, res, next) => {
    const reviews = await Review.find({ user: req.user.id, isActive: true })
        .populate('product', 'name price category images')
        .sort('-createdAt');

    res.status(200).json({
        success: true,
        count: reviews.length,
        data: { reviews }
    });
});

const voteHelpful = asyncHandler(async (req, res, next) => {
    const review = await Review.findById(req.params.id);

    if (!review) {
        return next(new ApiError('Review not found', 404));
    }

    review.helpfulVotes += 1;
    await review.save();

    res.status(200).json({
        success: true,
        message: 'Vote recorded successfully',
        data: { helpfulVotes: review.helpfulVotes }
    });
});

const getReviewStats = asyncHandler(async (req, res, next) => {
    const stats = await Review.aggregate([
        { $match: { product: require('mongoose').Types.ObjectId(req.params.productId) } },
        {
            $group: {
                _id: '$rating',
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: -1 } }
    ]);

    const totalReviews = stats.reduce((sum, item) => sum + item.count, 0);
    const ratingBreakdown = {};

    stats.forEach((item) => {
        ratingBreakdown[item._id] = {
            count: item.count,
            percentage: Math.round((item.count / totalReviews) * 100)
        };
    });

    res.status(200).json({
        success: true,
        data: {
            totalReviews,
            ratingBreakdown
        }
    });
});

module.exports = {
    getAllReviews,
    getReview,
    createReview,
    updateReview,
    deleteReview,
    getMyReviews,
    voteHelpful,
    getReviewStats
};
