## XRDS Signout *Backend*
## Code Description
This project has been built with TypeScript. In order to run this codebase, a reverse proxy must be set up. All source code is located in the src/ directory, and all built code will be placed in the dist/ directory.

## Prerequisites
- Node.JS
- MongoDB

## Reverse Proxy Setup
Any reverse proxy can be used, however, I personally use NGINX. Point api.domain.com to the backend, and point domain.com to the frontend. The reason this is done is that a secure cookie is set called __Secure-Fingerprint and requires that the api server and frontend server are on the same TLD.

## Authentication Design
The authentication for this project was built using JWTs (JSON Web Tokens). JWTs allow for information to be signed by the backend, sent to the client as a payload, and then sent back to the backend. The backend is able to verify that the payload has not been altered. In the use case of this project, when the user signs in, they are given two JWT tokens. One is a refresh token, and one is an access token. The refresh token contains its ID and a fingerprint, and the access token contains the actual user details (see `AccessTokenPayload` and `RefreshTokenPayload` in `src/utils/jwt.util.ts`). The access token has a short expiry date, and the refresh token has a long expiry date. Since all the refresh token can do is get a new access token, it is not as important to keep secure. However, one of the measures that I have implemented is the fingerprinting system. When the user first signs in, they are given three things. The first is the access token, the second is the refresh token, and the third is a cookie that the browser saves. The cookie stores a random string of numbers and letters, called a fingerprint. This fingerprint is then hashed and added to the refresh token payload. When the user refreshes their access token by sending in their refresh token, the server compares the two fingerprints. One significant thing to note about JWTs is that anyone can read their contents, however, only the server can write to it. If, for example, the refresh token were to be stolen from the client's device, this token would be useless to an attacker. Even though they would be able to see the hashed version of the fingerprint, they would not be able to find what the original fingerprint was.

## Installation
1. Install packages using `npm install`
2. Create a local development environment by creating a .env file on the root directory with the fields located in src/config.ts
3. Build the project using `npm run build`, or temporarily start it using `npm run start-dev`
4. `npm start` if project has been built instead of dev-started

## Todo
1. [ ] Set up tests