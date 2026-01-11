use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Algorithm, Argon2, Params, Version,
};

fn create_argon2() -> Argon2<'static> {
    let params = Params::new(
        46_104,  // m_cost: 46,104 KiB (~46 MiB)
        1,       // t_cost: 1 iteration
        1,       // p_cost: parallelism
        Some(32) // output length: 32 bytes (256 bits)
    ).expect("valid argon2 params");

    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
}
use worker::Context;
use worker::Env;
use worker::Method;
use worker::Request;
use worker::Response;

#[worker::event(fetch)]
async fn main(req: Request, _env: Env, _ctx: Context) -> worker::Result<Response> {
    let result = match (req.method(), req.path().as_ref()) {
        (Method::Post, "/hash") => hash_handler(req).await,
        (Method::Post, "/verify") => verify_handler(req).await,
        _ => Err(Error::InvalidRoute),
    };

    match result {
        Ok(body) => Response::ok(body),
        Err(err) => err.to_response(),
    }
}

// HASH

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HashRequest {
    pub password: String,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HashResponse {
    pub hash: String,
}

async fn hash_handler(mut req: Request) -> Result<String, Error> {
    let hash_req: HashRequest = req
        .json()
        .await
        .map_err(|err| Error::DecodeBody(err.to_string()))?;

    let password_hash = hash(&hash_req.password)?;

    let hash_response = HashResponse {
        hash: password_hash,
    };
    serde_json::to_string(&hash_response).map_err(|err| Error::EncodeBody(err.to_string()))
}

fn hash(password: &str) -> Result<String, Error> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = create_argon2();

    argon2
        .hash_password(password.as_bytes(), &salt)
        .map(|password_hash| password_hash.to_string())
        .map_err(|err| Error::Hash(err.to_string()))
}

// VERIFY

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VerifyRequest {
    pub password: String,
    pub hash: String,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VerifyResponse {
    pub matches: bool,
}

async fn verify_handler(mut req: Request) -> Result<String, Error> {
    let options: VerifyRequest = req
        .json()
        .await
        .map_err(|err| Error::DecodeBody(err.to_string()))?;

    let matches = verify(&options)?;
    let verify_response = VerifyResponse { matches };
    serde_json::to_string(&verify_response).map_err(|err| Error::EncodeBody(err.to_string()))
}

fn verify(options: &VerifyRequest) -> Result<bool, Error> {
    let password_hash = PasswordHash::new(&options.hash)
        .map_err(|err| Error::InvalidPasswordHash(err.to_string()))?;

    let argon2 = create_argon2();

    match argon2.verify_password(options.password.as_bytes(), &password_hash) {
        Ok(()) => Ok(true),

        Err(err) => match err {
            argon2::password_hash::Error::Password => Ok(false),
            _ => Err(Error::Verify(err.to_string())),
        },
    }
}

// ERROR

#[derive(Debug)]
enum Error {
    InvalidRoute,
    DecodeBody(String),
    EncodeBody(String),
    Hash(String),
    InvalidPasswordHash(String),
    Verify(String),
}

impl Error {
    fn to_response(&self) -> worker::Result<Response> {
        match self {
            Error::InvalidRoute => Response::error("Route not found", 404),
            Error::DecodeBody(err) => {
                Response::error(format!("Failed to decode request body: {}", err), 400)
            }
            Error::EncodeBody(err) => {
                Response::error(format!("Failed to encode response body: {}", err), 500)
            }
            Error::Hash(err) => Response::error(format!("Failed to hash password: {}", err), 500),
            Error::InvalidPasswordHash(err) => {
                Response::error(format!("Invalid password hash: {}", err), 400)
            }
            Error::Verify(err) => {
                Response::error(format!("Failed to verify password: {}", err), 500)
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hash_produces_valid_argon2id_format() {
        let password = "testpassword123";
        let hashed = hash(password).unwrap();

        assert!(hashed.starts_with("$argon2id$"), "should use argon2id algorithm");
        assert!(hashed.contains("$v=19$"), "should use version 0x13 (19)");
        assert!(hashed.contains("$m=46104,t=1,p=1$"), "should use correct params");
    }

    #[test]
    fn hash_produces_different_hashes_for_same_password() {
        let password = "testpassword123";
        let hash1 = hash(password).unwrap();
        let hash2 = hash(password).unwrap();

        assert_ne!(hash1, hash2, "different salts should produce different hashes");
    }

    #[test]
    fn verify_correct_password_returns_true() {
        let password = "testpassword123";
        let hashed = hash(password).unwrap();

        let request = VerifyRequest {
            password: password.to_string(),
            hash: hashed,
        };

        assert!(verify(&request).unwrap(), "correct password should verify");
    }

    #[test]
    fn verify_wrong_password_returns_false() {
        let password = "testpassword123";
        let hashed = hash(password).unwrap();

        let request = VerifyRequest {
            password: "wrongpassword".to_string(),
            hash: hashed,
        };

        assert!(!verify(&request).unwrap(), "wrong password should not verify");
    }

    #[test]
    fn verify_invalid_hash_format_returns_error() {
        let request = VerifyRequest {
            password: "test".to_string(),
            hash: "not-a-valid-hash".to_string(),
        };

        assert!(verify(&request).is_err(), "invalid hash format should error");
    }

    #[test]
    fn hash_handles_unicode_passwords() {
        let password = "пароль密码🔐";
        let hashed = hash(password).unwrap();

        let request = VerifyRequest {
            password: password.to_string(),
            hash: hashed,
        };

        assert!(verify(&request).unwrap(), "unicode password should verify");
    }

    #[test]
    fn hash_handles_empty_password() {
        let password = "";
        let hashed = hash(password).unwrap();

        let request = VerifyRequest {
            password: password.to_string(),
            hash: hashed,
        };

        assert!(verify(&request).unwrap(), "empty password should hash and verify");
    }

    #[test]
    fn hash_handles_long_password() {
        let password = "a".repeat(1000);
        let hashed = hash(&password).unwrap();

        let request = VerifyRequest {
            password: password.to_string(),
            hash: hashed,
        };

        assert!(verify(&request).unwrap(), "long password should hash and verify");
    }

    #[test]
    fn verify_similar_passwords_do_not_match() {
        let password = "testpassword123";
        let hashed = hash(password).unwrap();

        // Test various similar passwords
        let similar = vec![
            "testpassword124",    // off by one
            "Testpassword123",    // case change
            "testpassword123 ",   // trailing space
            " testpassword123",   // leading space
            "testpassword12",     // truncated
        ];

        for similar_pw in similar {
            let request = VerifyRequest {
                password: similar_pw.to_string(),
                hash: hashed.clone(),
            };
            assert!(!verify(&request).unwrap(), "similar password '{}' should not verify", similar_pw);
        }
    }
}
