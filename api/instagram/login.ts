import { IgApiClient } from "instagram-private-api";

interface LoginProps {
  client: IgApiClient;
}

const data = {
  username: process.env.IG_USERNAME,
  password: process.env.IG_PASSWORD,
};

const login = async ({ client }: LoginProps) => {
  console.log("Logging into user:", data.username);
  
  if (!data.username || !data.password) {
    throw new Error("IG_USERNAME or IG_PASSWORD not set in .env file");
  }
  
  client.state.generateDevice(data.username);

  try {
    await client.account.login(data.username, data.password);
    console.log("✓ Successfully logged into Instagram");
    
    // Save session
    const serialized = await client.state.serialize();
    const fs = require("fs");
    fs.writeFileSync("./login.json", JSON.stringify(serialized));
    console.log("✓ Session saved to login.json");
  } catch (error) {
    console.error("✗ Failed to login to Instagram:", error.message);
    throw error;
  }
};

export default login;
