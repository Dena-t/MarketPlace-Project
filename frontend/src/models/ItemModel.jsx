export class ItemModel {
    constructor(userId, itemId, title, description, price, location, condition, images, date, status) {
        this.userId = userId,
        this.itemId = itemId;
        this.title = title;
        this.description = description;
        this.price = price;
        this.location = location;
        this.condition = condition;
        this.images = images; // Array of image URLs
        this.date = date;
        this.status = status;
    }
}