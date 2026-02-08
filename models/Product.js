const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Please provide a product name'],
            trim: true,
            maxlength: [100, 'Product name cannot exceed 100 characters']
        },
        description: {
            type: String,
            required: [true, 'Please provide a product description'],
            maxlength: [2000, 'Description cannot exceed 2000 characters']
        },
        price: {
            type: Number,
            required: [true, 'Please provide a product price'],
            min: [0, 'Price cannot be negative']
        },
        category: {
            type: String,
            required: [true, 'Please provide a product category'],
            enum: {
                values: ['electronics', 'clothing', 'books', 'home', 'sports', 'beauty', 'toys', 'food', 'weapon', 'other'],
                message: 'Please select a valid category'
            }
        },
        brand: {
            type: String,
            trim: true,
            maxlength: [50, 'Brand name cannot exceed 50 characters']
        },
        stock: {
            type: Number,
            required: [true, 'Please provide stock quantity'],
            min: [0, 'Stock cannot be negative'],
            default: 0
        },
        images: [
            {
                url: {
                    type: String,
                    required: true
                },
                alt: {
                    type: String,
                    default: 'Product image'
                }
            }
        ],
        averageRating: {
            type: Number,
            min: [0, 'Rating cannot be negative'],
            max: [5, 'Rating cannot exceed 5'],
            default: 0
        },
        numberOfReviews: {
            type: Number,
            default: 0
        },
        isActive: {
            type: Boolean,
            default: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

ProductSchema.virtual('reviews', {
    ref: 'Review',
    localField: '_id',
    foreignField: 'product',
    justOne: false
});

ProductSchema.index({ name: 'text', description: 'text' });
ProductSchema.index({ category: 1, price: 1 });
ProductSchema.index({ averageRating: -1 });

ProductSchema.statics.calculateAverageRating = async function (productId) {
    const Review = mongoose.model('Review');

    const stats = await Review.aggregate([
        { $match: { product: productId } },
        {
            $group: {
                _id: '$product',
                averageRating: { $avg: '$rating' },
                numberOfReviews: { $sum: 1 }
            }
        }
    ]);

    if (stats.length > 0) {
        await this.findByIdAndUpdate(productId, {
            averageRating: Math.round(stats[0].averageRating * 10) / 10,
            numberOfReviews: stats[0].numberOfReviews
        });
    } else {
        await this.findByIdAndUpdate(productId, {
            averageRating: 0,
            numberOfReviews: 0
        });
    }
};

module.exports = mongoose.model('Product', ProductSchema);
