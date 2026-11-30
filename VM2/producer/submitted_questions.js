const express = require('express')
const app = express()
const amqp = require('amqplib')
const axios = require('axios')
app.use(express.json())

const APP_PRODUCER_PORT = process.env.SUBMITTED_QUESTION_PORT || 3201;
const RMQ_PRODUCER_PORT = process.env.RABBITMQ_PORT || 5672;
const RMQ_USER_NAME = process.env.RABBITMQ_USER || 'guest';
const RMQ_PASSWORD = process.env.RABBITMQ_PASS || 'guest';
const RMQ_HOST = process.env.RMQ_HOST || 'rabbitmq';


let gConnection
let gChannel

let VM1_IP = '10.0.0.4'
let VM1_PORT = 4001

app.get("/", (req,res) => {
    res.send(`Submitted quesrtions is working`)
})

app.get("/getQuestions", async(req,res) => {
  try {

        let jsonList = await getFromQueue()
        if(jsonList)
        {
          res.json(jsonList)
        }
        else
        {
          res.status(204).send("Submitted_Questions Queue Empty")
        }
      } catch (err) {
        res.status(500).send("Error with getting from Sumbitted Questions Queue")
      }
})

async function getFromQueue() {

  try{
        await gChannel.assertQueue("questionQueue", { durable: true }) 

        let jsonList = []
        //gChannel.prefetch(1);
        return await new Promise((resolve, reject) => {
          setTimeout(() => {resolve(jsonList)}, 5000)
          gChannel.consume("questionQueue", async (message) => {
            if (message) {
                let json = JSON.parse(message.content.toString());
                console.log(json);
                gChannel.ack(message); 
                newList.push(json)
            }
          }, { noAck: false });
          resolve(newList)
        })
      }
      catch(err)
      {

      }

    //   await gChannel.assertQueue("questionQueue", { durable: true }) 

    //   gChannel.prefetch(1);
    //   gChannel.consume("questionQueue", async (message) => {
    //     if (message) {
    //         let json = JSON.parse(message.content.toString());
    //         console.log(json);
    
    //         try {
    //             const payload = await fetch(`http://${VM1_IP}:${VM1_PORT}/submitQuestion`, {
    //                 method: "POST",
    //                 headers: { "Content-Type": "application/json" },
    //                 body: JSON.stringify(json),
    //             });
    
    //             if (!payload.ok) {
    //                 throw (`Failed to send data: ${payload.statusText}`);
    //             } else {
    //               await new Promise(resolve => setTimeout(resolve, 1000));
    //                 gChannel.ack(message); 
    //             }
    //         } catch (err) {
    //             console.error(`Error sending message: ${err}`);
    //             gChannel.nack(message, false, true);
    //         }
    //     }
    // }, { noAck: false });




        // gChannel.consume("questionQueue", async (message) => {
        // let msg = JSON.parse(message.content.toString()) 
        // console.log(msg)

        // try{
        //   const payload = await fetch(`http://${VM1_IP}:${VM1_PORT}/submitQuestion`, {method: "POST",  headers: {"Content-Type": "application/json"  }, body: JSON.stringify(msg) })
        //   if(!payload.ok)
        //   {
        //     throw (`Failed to send data: ${payload.statusText}`);
        //   }
        //   else
        //   {
        //     gChannel.ack(message) 
        //   }
        // }
        // catch(err){
        //   console.log(`${err}`)
        // }
       
        // })

      }




app.post("/question", async (req,res) => {
  // let questionJson = { category: 'sports',
  //    questionText: 'how many games in a premier league season per team?',
  //    answers: {answer1: 37 ,answer2: 40,answer3: 38,answer4: 39},
  //    correctAnswer: 3,
  //   }

  let questionJson = req.body

  try{
    const queue = await gChannel.assertQueue("questionQueue", {durable: true})
    console.log(`questionQueue queue created`)
    const buffer = Buffer.from(JSON.stringify(questionJson))
    console.log(`Buffer content: ${buffer.toString('hex')}`)
    await gChannel.sendToQueue("questionQueue", buffer, { persistent: true }) 
    console.log(questionJson)
    res.status(201).send(`${questionJson} queued`)
    // getFromQueue()
  }
  catch(err)
  {
    console.log(`Failed to send question to queue. ${err}`)
    res.status(204).send(`${err}`)
  }

})

const server = app.listen(APP_PRODUCER_PORT, () =>  console.log(`Listening on port ${APP_PRODUCER_PORT}`))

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
  
    const URL = `amqp://${RMQ_USER_NAME}:${RMQ_PASSWORD}@${RMQ_HOST}:${RMQ_PRODUCER_PORT}/`
    console.log(`URL: ${URL}`)
    try{
        console.log(`connecting to rabbitMQ at ${RMQ_HOST}:${RMQ_PRODUCER_PORT}`) 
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
    
    console.log(`Shutting down node server listening on port ${APP_PRODUCER_PORT}`)
    server.close() 
    console.log(`Closing app with process.exit(1)`)
    process.exit(1)  
}
  

createQueueConnection();

