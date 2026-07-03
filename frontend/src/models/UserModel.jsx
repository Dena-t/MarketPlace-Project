export class UserModel {
    constructor(
        userId,
        firstName,
        lastName,
        phoneNumber,
        email,
        address1 = '',
        address2 = '',
        city = '',
        postalCode = '',
        registeredDate = new Date().toISOString()
    ) {
        this.userId = userId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.phoneNumber = phoneNumber;
        this.email = email;
        this.address1 = address1;
        this.address2 = address2;
        this.city = city;
        this.postalCode = postalCode;
        this.registeredDate = registeredDate;
    }
}
