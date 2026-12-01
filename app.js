const path = require("path");
const fs = require("fs");
const os = require("os");
const zlib = require("zlib");
const http = require("http");
const { EventEmitter } = require("events");
const { pipeline } = require("stream");

const logCurrentPath = () => {
  console.log({ File: __filename, Dir: __dirname });
};

const getFileName = (filePath) => {
  return path.basename(filePath);
};

const buildPath = (obj) => {
  return path.format(obj);
};

const getExtension = (filePath) => {
  return path.extname(filePath);
};

const getNameAndExt = (filePath) => {
  const parsed = path.parse(filePath);
  return { Name: parsed.name, Ext: parsed.ext };
};

const isAbsolutePath = (filePath) => {
  return path.isAbsolute(filePath);
};

const joinSegments = (...segments) => {
  return path.join(...segments);
};

const resolvePath = (relativePath) => {
  return path.resolve(relativePath);
};

const joinTwoPaths = (path1, path2) => {
  return path.join(path1, path2);
};

const deleteFile = (filePath) => {
  fs.unlink(filePath, (err) => {
    if (err) {
      console.log("Error:", err.message);
      return;
    }
    console.log(`The ${path.basename(filePath)} is deleted.`);
  });
};

const createFolder = (folderPath) => {
  try {
    fs.mkdirSync(folderPath);
    console.log("Success");
  } catch (err) {
    console.log("Error:", err.message);
  }
};

const startEmitter = new EventEmitter();
startEmitter.on("start", () => {
  console.log("Welcome event triggered!");
});

const loginEmitter = new EventEmitter();
loginEmitter.on("login", (username) => {
  console.log(`User logged in: ${username}`);
});

const readFileSyncExample = (filePath) => {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    console.log("the file content =>", content);
  } catch (err) {
    console.log("Error:", err.message);
  }
};

const writeFileAsync = (filePath, content) => {
  fs.writeFile(filePath, content, (err) => {
    if (err) {
      console.log("Error:", err.message);
      return;
    }
    console.log("File saved successfully");
  });
};

const checkExists = (dirPath) => {
  return fs.existsSync(dirPath);
};

const getOsInfo = () => {
  return { Platform: os.platform(), Arch: os.arch() };
};

const readInChunks = (filePath) => {
  const readStream = fs.createReadStream(filePath, { encoding: "utf-8", highWaterMark: 16 });
  readStream.on("data", (chunk) => {
    console.log("Chunk:", chunk);
  });
  readStream.on("end", () => {
    console.log("Finished reading file");
  });
  readStream.on("error", (err) => {
    console.log("Error:", err.message);
  });
};

const copyWithStreams = (source, dest) => {
  const readStream = fs.createReadStream(source);
  const writeStream = fs.createWriteStream(dest);
  readStream.pipe(writeStream);
  writeStream.on("finish", () => {
    console.log("File copied using streams");
  });
  readStream.on("error", (err) => console.log("Error:", err.message));
};

const compressFile = (source, dest) => {
  pipeline(
    fs.createReadStream(source),
    zlib.createGzip(),
    fs.createWriteStream(dest),
    (err) => {
      if (err) {
        console.log("Pipeline failed:", err.message);
      } else {
        console.log("Pipeline succeeded, file compressed");
      }
    }
  );
};

logCurrentPath();
console.log(getFileName("/user/files/report.pdf"));
console.log(buildPath({ dir: "/folder", name: "app", ext: ".js" }));
console.log(getExtension("/docs/readme.md"));
console.log(getNameAndExt("/home/app/main.js"));
console.log(isAbsolutePath("/home/user/file.txt"));
console.log(joinSegments("src", "components", "App.js"));
console.log(resolvePath("./index.js"));
console.log(joinTwoPaths("/folder1", "folder2/file.txt"));

fs.writeFileSync("./temp.txt", "temp file");
deleteFile("./temp.txt");

if (!fs.existsSync("./newFolder")) {
  createFolder("./newFolder");
}

startEmitter.emit("start");
loginEmitter.emit("login", "Ahmed");

fs.writeFileSync("./notes.txt", "This is a note.");
readFileSyncExample("./notes.txt");

writeFileAsync("./async.txt", "Async save");

console.log(checkExists("./notes.txt"));

console.log(getOsInfo());

fs.writeFileSync("./big.txt", "This is a big file with some text inside it to read in chunks.");
readInChunks("./big.txt");

fs.writeFileSync("./source.txt", "source content");
copyWithStreams("./source.txt", "./dest.txt");

fs.writeFileSync("./data.txt", "data to be compressed");
compressFile("./data.txt", "./data.txt.gz");

const PORT = 3000;
const usersPath = path.join(__dirname, "users.json");

if (!fs.existsSync(usersPath)) {
  fs.writeFileSync(usersPath, "[]");
}

const readUsers = () => {
  const data = fs.readFileSync(usersPath, "utf-8");
  return JSON.parse(data || "[]");
};

const writeUsers = (users) => {
  fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));
};

const sendResponse = (res, status, data) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
};

const server = http.createServer((req, res) => {
  const { method, url } = req;
  const parts = url.split("/");
  const resource = parts[1];
  const id = parts[2];

  if (resource !== "user") {
    return sendResponse(res, 404, { message: "Route not found." });
  }

  if (method === "POST" && !id) {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      let newUser;
      try {
        newUser = JSON.parse(body);
      } catch (err) {
        return sendResponse(res, 400, { message: "Invalid JSON." });
      }

      const users = readUsers();
      const emailExists = users.find((user) => user.email === newUser.email);
      if (emailExists) {
        return sendResponse(res, 409, { message: "Email already exists." });
      }

      const lastId = users.length > 0 ? users[users.length - 1].id : 0;
      const user = {
        id: lastId + 1,
        name: newUser.name,
        age: newUser.age,
        email: newUser.email,
      };
      users.push(user);
      writeUsers(users);
      sendResponse(res, 201, { message: "User added successfully." });
    });
  } else if (method === "PATCH" && id) {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      let data;
      try {
        data = JSON.parse(body);
      } catch (err) {
        return sendResponse(res, 400, { message: "Invalid JSON." });
      }

      const users = readUsers();
      const index = users.findIndex((user) => user.id === Number(id));
      if (index === -1) {
        return sendResponse(res, 404, { message: "User ID not found." });
      }

      if (data.email) {
        const used = users.find((u) => u.email === data.email && u.id !== Number(id));
        if (used) {
          return sendResponse(res, 409, { message: "Email already exists." });
        }
      }

      const updated = [];
      if (data.name !== undefined) {
        users[index].name = data.name;
        updated.push("name");
      }
      if (data.age !== undefined) {
        users[index].age = data.age;
        updated.push("age");
      }
      if (data.email !== undefined) {
        users[index].email = data.email;
        updated.push("email");
      }

      writeUsers(users);
      sendResponse(res, 200, { message: `User ${updated.join(", ")} updated successfully.` });
    });
  } else if (method === "DELETE" && id) {
    const users = readUsers();
    const index = users.findIndex((user) => user.id === Number(id));
    if (index === -1) {
      return sendResponse(res, 404, { message: "User ID not found." });
    }
    users.splice(index, 1);
    writeUsers(users);
    sendResponse(res, 200, { message: "User deleted successfully." });
  } else if (method === "GET" && !id) {
    const users = readUsers();
    sendResponse(res, 200, users);
  } else if (method === "GET" && id) {
    const users = readUsers();
    const user = users.find((u) => u.id === Number(id));
    if (!user) {
      return sendResponse(res, 404, { message: "User not found." });
    }
    sendResponse(res, 200, user);
  } else {
    sendResponse(res, 404, { message: "Route not found." });
  }
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
