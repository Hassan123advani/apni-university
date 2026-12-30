@id cloud | code SKILL | sem 9 | credits Skill
# Cloud Computing and DevOps
Put your project online, keep it running and ship changes without fear.
## Cloud models and services
Cloud means renting computing over the internet and paying for what you use. NIST names five features: on-demand self-service, broad network access, resource pooling, rapid elasticity and measured service.

| Model | You manage | Example |
|---|---|---|
| IaaS | OS, runtime, app | AWS EC2 |
| PaaS | only the app | Render, Heroku |
| SaaS | nothing | Gmail |
| FaaS (serverless) | single functions | AWS Lambda |

**Deployment:** public, private, hybrid, community.

### Scaling
- **Vertical:** a bigger machine. Simple, but has a limit.
- **Horizontal:** more machines behind a load balancer. The app must be *stateless*: keep sessions in a database or cache, not in the server's memory.

### Regions and zones
A **region** is a place; an **availability zone** is one or more separate data centres in it. Running in two zones survives the failure of one.

### Shared responsibility
The provider protects the hardware; **you** protect your data, passwords and settings. A public storage bucket is your mistake, not theirs.
?? Render, where you only push code, is an example of:
+ PaaS
- IaaS
- SaaS
- On-premises
= The provider runs the servers and the system. You bring only the application.
?? Adding more servers is:
+ Horizontal scaling
- Vertical scaling
- Virtualization
- Caching
= Making one server bigger is vertical scaling.
?? In the shared responsibility model, passwords are the duty of:
+ The customer
- The provider
- The government
- Nobody
= The provider protects the building and hardware. Accounts and data are yours.
!! Compare vertical and horizontal scaling. :: Vertical: add CPU or RAM to one machine; no change in code, but there is an upper limit and a single point of failure, often with downtime. Horizontal: add machines with a load balancer; almost no limit and it survives failures, but the application must be stateless.
?? Gmail is an example of:
+ SaaS
- PaaS
- IaaS
- FaaS
= It is finished software used through a browser.
?? Serverless functions are billed by:
+ Use
- Year
- Number of developers
- Code length
= When nothing runs, you pay little or nothing.
!! Compare IaaS, PaaS and SaaS. :: IaaS gives virtual machines and networks, and you manage the system and above (AWS EC2). PaaS runs your code, and you manage only the application and data (Render). SaaS is ready software for end users (Gmail). Control falls and ease rises along this order.
!! Compare public, private and hybrid clouds. :: Public: shared provider infrastructure, cheap to start and easy to grow. Private: for one organization, more control and cost. Hybrid: both joined, for example private for patient records and public for the website.
## Containers and CI/CD
### Container or virtual machine?
| | VM | Container |
|---|---|---|
| Includes | a full OS | the app and its libraries |
| Kernel | its own | shared with the host |
| Start | minutes | seconds |
| Isolation | stronger | weaker |

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["node", "server.js"]
```

`package.json` is copied first so that Docker can reuse the installed layer when only your code changes. An **image** is the template; a **container** is a running copy. **Kubernetes** runs many containers, restarts failed ones and scales them.

### CI/CD
- **Continuous integration:** every push is built and tested automatically.
- **Continuous delivery:** every good build is *ready* to release with one click.
- **Continuous deployment:** it goes live automatically.

### Safe releases
- **Blue-green:** two environments, switch the traffic, switch back if it fails.
- **Canary:** give the new version to 5% of users first.

Never put passwords in the code or the image; use environment variables or a secret manager.
?? Containers on one host share the:
+ Kernel
- Files of all apps
- IP address of the user
- Source code
= Virtual machines each carry a full system, so they are heavier.
?? Releasing to a small group of users first is:
+ Canary
- Blue-green
- Rollback
- Regression
= If something is wrong, only a few people notice, and you can go back.
?? A running copy of an image is a:
+ Container
- Layer
- Registry
- Volume
= An image is the template. Many containers can run from one.
!! Differentiate between continuous delivery and continuous deployment. :: In both, every change is built and tested automatically. In continuous delivery the release to users needs a manual approval. In continuous deployment every change that passes the tests goes live without any manual step.
?? Which file describes how to build an image?
+ Dockerfile
- package.json
- README
- index.html
= It lists the base image, files to copy and the command to start.
?? What does CI do on every push?
+ Builds and tests the code
- Deletes old code
- Buys servers
- Writes documentation
= Problems are found within minutes, while the change is still fresh.
!! Compare virtual machines and containers. :: A virtual machine has its own operating system on virtual hardware: strong isolation, gigabytes in size, starts in minutes. A container shares the host's kernel and packs only the app and its libraries: megabytes, starts in seconds, but isolation is weaker.
!! What is Kubernetes used for? :: Running many containers on many machines. It starts the number of copies you ask for, restarts failed ones, spreads traffic, scales up and down and rolls out new versions step by step. For a small app it is usually more than you need.
