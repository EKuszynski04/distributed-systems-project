# Distributed  Systems Project

University final year project to develop a fully distributed system. A microservice based multiple choice question and answer service. Implements a containerised architecture that allows users to request ramdom multiple choice questions and submit new ones asynchronously.

## Architecture

This system can be broken down into a loosley couples services each running on their own docker container on a custom network achieved thorgh Microsoft Azure virtual machines and networks.

-  **Question Service:** *Serves as the frontend UI and provides APIs to fetch data from database.*
-  **Submit Service:** *Serves the submittion UI and pushses new quesitons to RabbitMQ queue.*
-  **ETL Service** *Consumes RabbitMQ queues and transforms the data before loading to data base.*
-  **Moderate Service:** *A admin dashboard that allows for moderation, editing, rejecting and allowing questions from the queue before they hit the database*
-  **API Gateway (Kong):** *Is a single entry point for all external traffic and handles rate limiting for the Question Service*

![Architecture](/architecture.jpg)


## Key Features

- [x] **Microservices** *NodeJS + Express*
- [x] **Containerisation** *Docker + Docker Compose*
- [x] **Message Broker** *RabbitMQ for asynchronous decoupling*
- [x] **API Gateway** *Kong for routing and rate limiting*
- [x] **Databases** *MySQL + MongoDB*

## Extras

Youtube video showcase (no sound):
https://youtu.be/FUo45S1pWUc


