const express = require('express')
const app = express()
const amqp = require('amqplib')
app.use(express.json())

let gConnection
let gChannel

const SUBMITRABBIQMQ_IP = "10.0.0.5"
const SUBMITRABBIQMQ_PORT = 3201

app.get("/getQuestion", async (req,res) => {
    console.log("Calling getFromQueue()")
    let question=[]

    try{
        question = await getFromQueue();
        console.log(`type: ${typeof(question)}`)
        if(question.length != 0)
        {
            console.log(`RabbitMQ is working and queue is NOT empty`)
            res.status(201).json(question)
        }
        else
        {
            console.log(`RabbitMQ is working but queue is empty `)
            res.status(500).send(`RabbitMQ is working but queue is empty `)
        }
    }
    catch(err)
    {
        console.log(`RabbitMQ is not responding : ${err} `)
        res.status(500).send(`RabbitMQ is not responding : ${err}`)
    }

})

const server = app.listen(process.env.MODERATED_QUESTION_PORT, () =>  console.log(`Listening on port ${process.env.MODERATED_QUESTION_PORT}`))

async function getFromQueue() {

    try{
        const payload = await fetch(`http://${SUBMITRABBIQMQ_IP}:${SUBMITRABBIQMQ_PORT}/getQuestions`)
        if(!payload.ok)
        {

        }
        else
        {
            return payload
        }
    }
    catch(err){
        
    }


    // try{
    //     gChannel.assertQueue("questionQueue", { durable: true }) 
    //     gChannel.prefetch(1);
    //     //console.log("Getting messages from questionQueue")

    //     let message = await gChannel.get("questionQueue", { noAck: false });

    //     if (message) {
    //         let json = JSON.parse(message.content.toString());
    //         console.log(json);
    //         gChannel.ack(message); 
    //         return json
    //     }
    //     else
    //     {
    //         console.log("No messeges. return empty list");
    //         return([]);  

    //     }
    
    
    // }
    // catch(err)
    // {
    //     console.log(`Problem with rabbitmq assert queue/consume queue : ${err}`)
    //     throw err; 
    // }  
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

async function createQueueConnection() {
  
    const URL = `amqp://${process.env.RABBITMQ_USER}:${process.env.RABBITMQ_PASS}@${process.env.RMQ_HOST}:${process.env.RABBITMQ_PORT}/`
    console.log(`URL: ${URL}`)
    try{
        console.log(`connecting to rabbitMQ at ${process.env.RMQ_HOST}:${process.env.RABBITMQ_PORT}`) 
        const rmq = await createConnection(URL) 
        gConnection = rmq.connection  
        gChannel = rmq.channel
  

        gConnection.on('error', (err) => {
        terminateApp(err)
        })
        
        gConnection.on('close', (err) => {
        terminateApp(err)
        })

    }
    catch(err)
    {
        terminateApp(err)
    }
}

function terminateApp(error) {
    console.log('Unexpected error: ', error.message ? error.message : error.stack)
  
    if (gConnection) {
      closeConnection(gConnection, gChannel)
      console.log(`Closing connections`)
    }
    
    console.log(`Shutting down node server listening on port ${process.env.MODERATED_QUESTION_PORT}`)
    server.close() 
    console.log(`Closing app with process.exit(1)`)
    process.exit(1)  
}


  

createQueueConnection();