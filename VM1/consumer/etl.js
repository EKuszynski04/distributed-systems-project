const express = require('express')
const app = express()
const amqp = require('amqplib')

app.use(express.json())

const DB_Type = process.env.DB_TYPE || "mongo"
const MYSQL_CODE = process.env.MYSQL_CODE || "./mySQL.js"
const MONGO_CODE = process.env.MONGO_CODE || "./mongo.js"

const APP_CONSUMER_PORT = process.env.ETL_APP_PORT
const RMQ_USER_NAME = process.env.RABBITMQ_USER
const RMQ_PASSWORD = process.env.RABBITMQ_PASS
const RMQ_HOST = process.env.RMQ_HOST
const RMQ_CONSUMER_PORT = process.env.RABBITMQ_PORT

let gConnection
let gChannel
const QUEUE_NAME = "MODERATED_QUESTIONS"


switch(DB_Type)
{
  case 'mysql': db = require(MYSQL_CODE); db.createConnectionPool(); break
  case 'mongo': db = require(MONGO_CODE); db.createConnection() ;break 
  default:
    throw new Error("DB_TYPE environment variable not intialised");
}


// check if it works
if(!db.checkConnection())
{
  app.use(express.static(__dirname, { index: '/public/html/404.html'}))
  // if not exit the program
  console.log(`error with connecting to database`)
  process.exit(1)
}

app.get("/", (req, res) => {
    res.send(`Consumer is up`)
})


const server = app.listen(APP_CONSUMER_PORT, () =>  console.log(`Listening on port ${APP_CONSUMER_PORT}`))



async function createQueueConnection() {
  try {
    const URL = `amqp://${RMQ_USER_NAME}:${RMQ_PASSWORD}@${RMQ_HOST}:${RMQ_CONSUMER_PORT}/`
    const rmq = await createConnection(URL) 
    console.log(`Connection created using: ${JSON.stringify(URL, null, 2)}}`)
    gConnection = rmq.connection  
    gChannel = rmq.channel
    console.log(`Channel opened : ${gChannel}`)
    startQuestionListener(gChannel, QUEUE_NAME) 

   
    gConnection.on('error', (err) => {
      terminateApp(err)
    })

  
    gConnection.on('close', () => {
      const error = { message: "Connection closed" }
      terminateApp(error)
    })

  }
  catch (err) {
    terminateApp(err)
  }
}

async function createConnection(URL) {
    try {
        const connection = await amqp.connect(URL)
        console.log(`Connected to rabbitmq using ${URL}`)
    
        const channel = await connection.createChannel() 
        console.log(`Channel created`)
    
        return { connection, channel } 
    
      } catch (err) {
        console.log(`Failed to connect to queue in createConection function`)
        throw err
      }
}

function terminateApp(error) {
    console.log('Unexpected error: ', error.message ? error.message : error.stack)
  
    if (gConnection) {
      closeConnection(gConnection, gChannel)
      console.log(`Closing connections`)
    }
    
    console.log(`Shutting down node server listening on port ${APP_CONSUMER_PORT}`)
    server.close() 
    console.log(`Closing app with process.exit(1)`)
    process.exit(1)  
}

async function closeConnection(connection,channel) {
    try {
        await channel.close()
        await connection.close()
        console.log(`Connection and channel closed`)
      } catch (err) {
        console.log(`Failed to close connection. ${err}`)
      }
}

async function startQuestionListener() {

    try {
      await gChannel.assertQueue(QUEUE_NAME, { durable: true }) 
      gChannel.prefetch(1)
      gChannel.consume(QUEUE_NAME, async (message) => {
        let msg = JSON.parse(message.content.toString()) 
        console.log(msg)
        let response = await db.submitQuestionList(msg);
        if(response)
        {
          console.log("message sent to datagbase // Acked")
          gChannel.ack(message) 
        }
        else
        {
          console.log("message not sent to datagbase // NoAck")
          gChannel.nack(message, false, true);
        }
      },{noAck: false }) 

    } catch (err) {
      throw err
    }
}

// async function insertIntoDatabase(questionJson) {
//   await new Promise(async (resolve) => {
//     let response = await db.submitQuestionList(questionJson);
//     resolve(response)
//   })
  
// }


createQueueConnection();
