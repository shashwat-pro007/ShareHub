from slowapi import Limiter
from slowapi.util import get_remote_address

# Used only on the login and signup routes.
limiter = Limiter(key_func=get_remote_address, default_limits=[])
