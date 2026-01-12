import bcrypt

class Hash:
    @staticmethod
    def bcrypt(password: str):
        # 1. Convert string to bytes (bcrypt requires bytes)
        pwd_bytes = password.encode('utf-8')
        # 2. Generate a random salt
        salt = bcrypt.gensalt()
        # 3. Hash the password
        hashed = bcrypt.hashpw(pwd_bytes, salt)
        # 4. Return as a string so we can save it in the DB
        return hashed.decode('utf-8')

    @staticmethod
    def verify(plain_password, hashed_password):
        # Convert both to bytes for comparison
        plain_bytes = plain_password.encode('utf-8')
        hashed_bytes = hashed_password.encode('utf-8')
        # Check if they match
        return bcrypt.checkpw(plain_bytes, hashed_bytes)